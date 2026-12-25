import { adminSupabase } from './supabase.js';

export interface CertificateRecord {
  certificate_id: string;
  user_id: string;
  language_code: string;
  level: string;
  holder_name: string;
  progress_at_issue: number;
  issued_at: string;
  signature: string;
  status: 'valid' | 'revoked';
  /** Stamped by the database from the plan: 'downloadable' or 'verifiable'. */
  verification_tier?: 'downloadable' | 'verifiable' | null;
}

export interface LearnerLanguage {
  /** The percentage of this learner's own level - the level the certificate is for. */
  progress: number;
  level: string;
}

export interface CertificateStore {
  getLearnerName(userId: string): Promise<string | null>;
  getLanguageProgress(userId: string, languageCode: string): Promise<LearnerLanguage | null>;
  findForUserAndLevel(userId: string, languageCode: string, level: string): Promise<CertificateRecord | null>;
  findById(certificateId: string): Promise<CertificateRecord | null>;
  listForUser(userId: string): Promise<CertificateRecord[]>;
  insert(record: CertificateRecord): Promise<CertificateRecord>;
}

/** Production store: the certificates table, reached with the service role. */
export function createSupabaseCertificateStore(): CertificateStore | null {
  if (!adminSupabase) return null;
  const db = adminSupabase;

  return {
    async getLearnerName(userId) {
      const { data } = await db.from('profiles').select('name').eq('id', userId).maybeSingle();
      return (data?.name as string) || null;
    },
    async getLanguageProgress(userId, languageCode) {
      const { data } = await db
        .from('user_languages')
        .select('level')
        .eq('user_id', userId)
        .eq('language_code', languageCode)
        .maybeSingle();
      if (!data) return null;
      const storedLevel = String(data.level || 'A0');

      // Every level carries its own percentage (migration 022).  A certificate
      // belongs to a level, so the one to offer is the highest level the
      // learner has actually finished - not the level their row happens to
      // say.  When nothing is finished yet, the stored level is reported with
      // its own number so the refusal quotes the right one.
      const { data: progress } = await db.rpc('language_progress', {
        p_user: userId,
        p_language: languageCode,
      });
      const levels = Array.isArray((progress as { levels?: unknown })?.levels)
        ? ((progress as { levels: { level: string; percent: number; certificate?: boolean }[] }).levels)
        : [];
      const done = levels.filter((entry) => (entry.certificate ?? Number(entry.percent) >= 80)).pop();
      if (done) return { progress: Number(done.percent) || 0, level: String(done.level) };
      const stored = levels.find((entry) => entry.level === storedLevel);
      return { progress: stored ? Number(stored.percent) || 0 : 0, level: storedLevel };
    },

    async findForUserAndLevel(userId, languageCode, level) {
      const { data } = await db
        .from('certificates')
        .select('*')
        .eq('user_id', userId)
        .eq('language_code', languageCode)
        .eq('level', level)
        .maybeSingle();
      return (data as CertificateRecord) || null;
    },
    async findById(certificateId) {
      const { data } = await db.from('certificates').select('*').eq('certificate_id', certificateId).maybeSingle();
      return (data as CertificateRecord) || null;
    },
    async listForUser(userId) {
      const { data } = await db
        .from('certificates')
        .select('*')
        .eq('user_id', userId)
        .order('issued_at', { ascending: false });
      return (data as CertificateRecord[]) || [];
    },
    async insert(record) {
      const { data, error } = await db.from('certificates').insert(record).select('*').single();
      if (error) throw new Error(error.message);
      return data as CertificateRecord;
    },
  };
}

export interface MemoryStoreSeed {
  learners?: Record<string, { name: string | null; languages: Record<string, LearnerLanguage> }>;
  certificates?: CertificateRecord[];
}

/**
 * In-memory store used by the test suite so the earning rule, the signature and
 * the PDF can be exercised without touching a real database.
 */
export function createMemoryCertificateStore(seed: MemoryStoreSeed = {}): CertificateStore {
  const learners = new Map(Object.entries(seed.learners || {}));
  const certificates = new Map((seed.certificates || []).map((row) => [row.certificate_id, row]));

  return {
    async getLearnerName(userId) {
      return learners.get(userId)?.name ?? null;
    },
    async getLanguageProgress(userId, languageCode) {
      return learners.get(userId)?.languages[languageCode] ?? null;
    },
    async findForUserAndLevel(userId, languageCode, level) {
      for (const row of certificates.values()) {
        if (row.user_id === userId && row.language_code === languageCode && row.level === level) return row;
      }
      return null;
    },
    async findById(certificateId) {
      return certificates.get(certificateId) ?? null;
    },
    async listForUser(userId) {
      return [...certificates.values()].filter((row) => row.user_id === userId);
    },
    async insert(record) {
      if (certificates.has(record.certificate_id)) throw new Error('duplicate certificate id');
      certificates.set(record.certificate_id, record);
      return record;
    },
  };
}
