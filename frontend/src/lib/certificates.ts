import { API_BASE } from './api';
import { supabase } from './supabase';

/**
 * Certificates of completion.
 *
 * The earning rule lives on the server (GET /policy); nothing here compares
 * progress to a number of its own. Everything a certificate displays comes from
 * the API, in the language the certificate is written in.
 */

export interface CertificateLabels {
  learner: string;
  language: string;
  level: string;
  issued: string;
  id: string;
  verify: string;
}

export interface CertificateDisplay {
  dir: 'ltr' | 'rtl';
  title: string;
  subtitle: string;
  body: string;
  labels: CertificateLabels;
  issuer_line: string;
}

export type CertificateTier = 'none' | 'downloadable' | 'verifiable';

export interface Certificate {
  certificate_id: string;
  holder_name: string;
  language_code: string;
  language_name: string;
  level: string;
  issued_at: string;
  status: 'valid' | 'revoked';
  /** null for a downloadable certificate: it is the learner's own file. */
  verification_url: string | null;
  verification_tier?: CertificateTier;
  display: CertificateDisplay;
}

export interface PlanEntitlement {
  plan: string;
  name_ar: string;
  name_en: string;
  max_level: string;
  certificate_allowed: boolean;
  certificate_tier: CertificateTier;
}

export interface CertificatePolicy {
  threshold: number;
  levels: string[];
  course: string;
  signing_configured: boolean;
}

export type VerifyResult =
  | { valid: true; certificate: Certificate }
  | { valid: false; reason: string };

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function getCertificatePolicy(): Promise<CertificatePolicy> {
  const response = await fetch(`${API_BASE}/api/certificates/policy`);
  if (!response.ok) throw new Error('Could not read the certificate policy.');
  return (await response.json()) as CertificatePolicy;
}

export class NotEligibleError extends Error {
  progress: number;
  threshold: number;

  constructor(message: string, progress: number, threshold: number) {
    super(message);
    this.progress = progress;
    this.threshold = threshold;
  }
}

/**
 * The plan does not include a certificate yet. This is not an error state for
 * the learner: it becomes an upgrade card with the server's own sentence.
 */
export class PlanRequiredError extends Error {
  requiredPlan: string;
  currentPlan: string;
  tier: CertificateTier;

  constructor(message: string, requiredPlan: string, currentPlan: string, tier: CertificateTier) {
    super(message);
    this.requiredPlan = requiredPlan;
    this.currentPlan = currentPlan;
    this.tier = tier;
  }
}

/** What this learner's plan earns: card, downloadable certificate, or verifiable. */
export async function getPlanEntitlement(): Promise<PlanEntitlement | null> {
  try {
    const headers = await authHeaders();
    const response = await fetch(`${API_BASE}/api/plans/mine`, { headers });
    if (!response.ok) return null;
    const body = await response.json();
    return {
      plan: body.plan,
      name_ar: body.name_ar,
      name_en: body.name_en,
      max_level: body.max_level,
      certificate_allowed: Boolean(body.certificate_allowed),
      certificate_tier: (body.certificate_tier || 'none') as CertificateTier,
    };
  } catch {
    return null;
  }
}

/** Issues the certificate for a language, or returns the one already earned. */
export async function issueCertificate(languageCode: string): Promise<Certificate> {
  const headers = await authHeaders();
  const response = await fetch(`${API_BASE}/api/certificates/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ language_code: languageCode }),
  });

  if (response.status === 409) {
    const body = await response.json().catch(() => ({}));
    throw new NotEligibleError(body.error || 'Not eligible yet.', body.progress ?? 0, body.threshold ?? 0);
  }
  if (response.status === 403) {
    const body = await response.json().catch(() => ({}));
    throw new PlanRequiredError(
      body.error || 'شهادة الإتمام بتبدأ من باقة Flow.',
      body.requiredPlan || 'flow',
      body.currentPlan || 'spark',
      (body.certificateTier || 'none') as CertificateTier,
    );
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Could not issue the certificate (${response.status}).`);
  }
  const body = await response.json();
  return body.certificate as Certificate;
}

export async function listMyCertificates(): Promise<Certificate[]> {
  const headers = await authHeaders();
  const response = await fetch(`${API_BASE}/api/certificates/mine`, { headers });
  if (!response.ok) return [];
  const body = await response.json();
  return (body.certificates || []) as Certificate[];
}

/** Public check. Never throws: an unreachable server is shown as unverified. */
export async function verifyCertificate(certificateId: string): Promise<VerifyResult> {
  try {
    const response = await fetch(`${API_BASE}/api/certificates/verify/${encodeURIComponent(certificateId)}`);
    if (!response.ok) return { valid: false, reason: 'unavailable' };
    const body = await response.json();
    if (body.valid) {
      const { valid, ...certificate } = body;
      void valid;
      return { valid: true, certificate: certificate as Certificate };
    }
    return { valid: false, reason: body.reason || 'invalid' };
  } catch {
    return { valid: false, reason: 'unavailable' };
  }
}

export function certificatePdfUrl(certificateId: string): string {
  return `${API_BASE}/api/certificates/${encodeURIComponent(certificateId)}/pdf`;
}
