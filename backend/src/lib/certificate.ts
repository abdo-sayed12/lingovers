import crypto from 'node:crypto';

/**
 * The single place the earning rule lives. Nothing else in the app or the API
 * may compare progress to a number of its own: the API is the only thing that
 * decides whether a certificate is issued, and the UI reads the value from
 * GET /api/certificates/policy.
 */
export const CERTIFICATE_PROGRESS_THRESHOLD = 80;

export const CEFR_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export function normalizeLevel(level: string | null | undefined): CefrLevel {
  const value = String(level || '').toUpperCase();
  return (CEFR_LEVELS as readonly string[]).includes(value) ? (value as CefrLevel) : 'A0';
}

export function levelIndex(level: string): number {
  const index = (CEFR_LEVELS as readonly string[]).indexOf(normalizeLevel(level));
  return index < 0 ? 0 : index;
}

const ID_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford: no I, L, O, U

/**
 * A public, unguessable, human-readable identifier: LV-XXXX-XXXX-XXXX.
 * It is the only thing a third party needs to verify a certificate.
 */
export function generateCertificateId(): string {
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]);
  return `LV-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export function normalizeCertificateId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
  if (!cleaned) return '';
  const body = cleaned.startsWith('LV') ? cleaned.slice(2) : cleaned;
  if (body.length !== 12) return '';
  return `LV-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export interface SignatureFields {
  certificateId: string;
  userId: string;
  languageCode: string;
  level: string;
  issuedAt: string;
}

/**
 * The exact bytes that are signed. Any change to any field, or to the order of
 * the fields, invalidates the signature. Bumping the prefix is how a future
 * format change would be introduced without breaking existing certificates.
 */
export function canonicalString(fields: SignatureFields): string {
  return [
    'lingoverse-certificate-v1',
    fields.certificateId,
    fields.userId,
    fields.languageCode.toLowerCase(),
    normalizeLevel(fields.level),
    new Date(fields.issuedAt).toISOString(),
  ].join('|');
}

export function signCertificate(fields: SignatureFields, secret: string): string {
  if (!secret) throw new Error('CERTIFICATE_SIGNING_SECRET is not configured');
  return crypto.createHmac('sha256', secret).update(canonicalString(fields), 'utf8').digest('hex');
}

/** Constant-time comparison, so a wrong signature leaks no timing information. */
export function verifyCertificateSignature(fields: SignatureFields, signature: string, secret: string): boolean {
  if (!secret || !signature) return false;
  let expected: Buffer;
  let given: Buffer;
  try {
    expected = Buffer.from(signCertificate(fields, secret), 'hex');
    given = Buffer.from(String(signature), 'hex');
  } catch {
    return false;
  }
  if (expected.length !== given.length || expected.length === 0) return false;
  return crypto.timingSafeEqual(expected, given);
}

export function isEligible(progress: number | null | undefined): boolean {
  return Number(progress) >= CERTIFICATE_PROGRESS_THRESHOLD;
}
