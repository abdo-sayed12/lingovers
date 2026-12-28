import { Router, type RequestHandler } from 'express';
import {
  CERTIFICATE_PROGRESS_THRESHOLD,
  isEligible,
  normalizeCertificateId,
  normalizeLevel,
  signCertificate,
  verifyCertificateSignature,
} from '../lib/certificate.js';
import { CERTIFICATE_COPY, certificateCopy, formatIssueDate } from '../lib/certificateCopy.js';
import { renderCertificatePdf } from '../lib/certificatePdf.js';
import type { CertificateRecord, CertificateStore } from '../lib/certificateStore.js';
import { generateCertificateId } from '../lib/certificate.js';
import { requireCertificateEntitlement } from '../middleware/planGuard.js';

export interface CertificateRouterDeps {
  store: CertificateStore | null;
  authenticate: RequestHandler;
  secret: string;
  siteUrl: string;
}

/** The certificate's own wording, in the language it is written in. */
function displayFor(record: CertificateRecord) {
  const copy = certificateCopy(record.language_code);
  const level = normalizeLevel(record.level);
  return {
    dir: copy.dir,
    title: copy.title,
    subtitle: copy.subtitle,
    body: copy.bodyTemplate
      .replace('{language}', copy.languageName)
      .replace('{level}', level)
      .replace('{date}', formatIssueDate(record.issued_at, copy.dir)),
    labels: copy.labels,
    issuer_line: copy.issuerLine,
  };
}

/** Fields a third party is allowed to see. Never the email, never the user id. */
function publicView(record: CertificateRecord, siteUrl: string) {
  const copy = certificateCopy(record.language_code);
  return {
    certificate_id: record.certificate_id,
    holder_name: record.holder_name,
    language_code: record.language_code,
    language_name: copy.languageName,
    level: normalizeLevel(record.level),
    issued_at: record.issued_at,
    status: record.status,
    verification_tier: record.verification_tier || 'verifiable',
    // Only the verifiable tier has a public page; a downloadable certificate
    // is the learner's own file and is not published anywhere.
    verification_url:
      (record.verification_tier || 'verifiable') === 'verifiable'
        ? `${siteUrl}/verify/${record.certificate_id}`
        : null,
    display: displayFor(record),
  };
}

function signatureFields(record: CertificateRecord) {
  return {
    certificateId: record.certificate_id,
    userId: record.user_id,
    languageCode: record.language_code,
    level: record.level,
    issuedAt: record.issued_at,
  };
}

export function createCertificateRouter(deps: CertificateRouterDeps): Router {
  const router = Router();
  const { store, authenticate, secret, siteUrl } = deps;

  const requireStore = (res: Parameters<RequestHandler>[1]) => {
    if (!store) {
      res.status(503).json({ error: 'Certificate storage is not configured.' });
      return false;
    }
    return true;
  };

  const requireSecret = (res: Parameters<RequestHandler>[1]) => {
    if (!secret) {
      res.status(503).json({ error: 'Certificate signing is not configured.' });
      return false;
    }
    return true;
  };

  /** The earning rule, published so the UI never hard-codes its own number. */
  router.get('/policy', (_req, res) => {
    res.json({
      threshold: CERTIFICATE_PROGRESS_THRESHOLD,
      levels: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'],
      course: 'CEFR-aligned',
      signing_configured: Boolean(secret),
    });
  });

  /**
   * Issue the certificate for a language, once the threshold is reached.
   * The pricing page includes certificates from Fluent up, so the plan gate
   * runs before the threshold is even read. The database trigger on
   * public.certificates enforces the same rule underneath this.
   */
  router.post('/issue', authenticate, requireCertificateEntitlement(), async (req, res) => {
    if (!requireStore(res) || !requireSecret(res)) return;

    const user = res.locals.supabaseUser as { id: string } | undefined;
    const languageCode = String((req.body || {}).language_code || '').toLowerCase().split(/[-_]/)[0];
    if (!user?.id) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return;
    }
    if (!languageCode || !CERTIFICATE_COPY[languageCode]) {
      res.status(400).json({ error: 'A supported language_code is required.' });
      return;
    }

    try {
      const progressRow = await store!.getLanguageProgress(user.id, languageCode);
      if (!progressRow) {
        res.status(404).json({ error: 'You have not started this language yet.' });
        return;
      }
      if (!isEligible(progressRow.progress)) {
        res.status(409).json({
          error: `Reach ${CERTIFICATE_PROGRESS_THRESHOLD}% in this language to earn its certificate.`,
          progress: progressRow.progress,
          threshold: CERTIFICATE_PROGRESS_THRESHOLD,
        });
        return;
      }

      const level = normalizeLevel(progressRow.level);
      const existing = await store!.findForUserAndLevel(user.id, languageCode, level);
      if (existing) {
        res.json({ certificate: publicView(existing, siteUrl), issued: false });
        return;
      }

      const holderName = (await store!.getLearnerName(user.id)) || 'LingoVerse learner';
      const record: CertificateRecord = {
        certificate_id: generateCertificateId(),
        user_id: user.id,
        language_code: languageCode,
        level,
        holder_name: holderName,
        progress_at_issue: progressRow.progress,
        issued_at: new Date().toISOString(),
        // The database trigger stamps the same value from the plan in force;
        // setting it here keeps the response honest even before a re-read.
        verification_tier: (res.locals.certificateTier as 'downloadable' | 'verifiable') || 'verifiable',
        signature: '',
        status: 'valid',
      };
      record.signature = signCertificate(signatureFields(record), secret);

      try {
        const saved = await store!.insert(record);
        res.status(201).json({ certificate: publicView(saved, siteUrl), issued: true });
      } catch (error) {
        // A concurrent request may have issued the same certificate first.
        const raced = await store!.findForUserAndLevel(user.id, languageCode, level);
        if (raced) {
          res.json({ certificate: publicView(raced, siteUrl), issued: false });
          return;
        }
        throw error;
      }
    } catch (error: any) {
      console.error('[certificates] issue failed:', error?.message);
      res.status(500).json({ error: 'Could not issue the certificate right now.' });
    }
  });

  /** Everything this learner has earned. */
  router.get('/mine', authenticate, async (_req, res) => {
    if (!requireStore(res)) return;
    const user = res.locals.supabaseUser as { id: string } | undefined;
    if (!user?.id) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return;
    }
    try {
      const rows = await store!.listForUser(user.id);
      res.json({ certificates: rows.map((row) => publicView(row, siteUrl)) });
    } catch (error: any) {
      console.error('[certificates] list failed:', error?.message);
      res.status(500).json({ error: 'Could not load your certificates.' });
    }
  });

  /** Public check. No login, no private data, never an error page. */
  router.get('/verify/:certificateId', async (req, res) => {
    if (!requireStore(res) || !requireSecret(res)) return;
    const certificateId = normalizeCertificateId(req.params.certificateId);
    if (!certificateId) {
      res.json({ valid: false, reason: 'not_found' });
      return;
    }

    try {
      const record = await store!.findById(certificateId);
      if (!record) {
        res.json({ valid: false, reason: 'not_found' });
        return;
      }
      // A downloadable certificate is never checkable by a third party.
      if ((record.verification_tier || 'verifiable') !== 'verifiable') {
        res.json({ valid: false, reason: 'not_verifiable' });
        return;
      }
      if (record.status !== 'valid') {
        res.json({ valid: false, reason: 'revoked', certificate_id: record.certificate_id });
        return;
      }
      const signatureOk = verifyCertificateSignature(signatureFields(record), record.signature, secret);
      if (!signatureOk) {
        res.json({ valid: false, reason: 'signature_mismatch', certificate_id: record.certificate_id });
        return;
      }
      res.json({ valid: true, ...publicView(record, siteUrl) });
    } catch (error: any) {
      console.error('[certificates] verify failed:', error?.message);
      res.status(500).json({ valid: false, reason: 'unavailable' });
    }
  });

  /** The PDF, generated here so it is identical for every learner. */
  router.get('/:certificateId/pdf', async (req, res) => {
    if (!requireStore(res) || !requireSecret(res)) return;
    const certificateId = normalizeCertificateId(req.params.certificateId);

    try {
      const record = certificateId ? await store!.findById(certificateId) : null;
      if (!record || record.status !== 'valid' || !verifyCertificateSignature(signatureFields(record), record.signature, secret)) {
        res.status(404).json({ error: 'Certificate not found.' });
        return;
      }

      const isVerifiable = (record.verification_tier || 'verifiable') === 'verifiable';

      // Downloadable-only (Flow) certificates are private to their owner, not public.
      if (!isVerifiable) {
        let authed = false;
        await new Promise<void>((resolve) => {
          authenticate(req, res, () => {
            authed = true;
            resolve();
          });
          if (res.headersSent) resolve();
        });
        if (!authed || res.headersSent) return;
        const user = res.locals.supabaseUser as { id?: string } | undefined;
        if (!user?.id || user.id !== record.user_id) {
          res.status(403).json({ error: 'This certificate is private to its holder.' });
          return;
        }
      }

      const pdf = await renderCertificatePdf({
        certificateId: record.certificate_id,
        holderName: record.holder_name,
        languageCode: record.language_code,
        level: record.level,
        issuedAt: record.issued_at,
        verificationUrl: isVerifiable ? `${siteUrl}/verify/${record.certificate_id}` : '',
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="LingoVerse-${record.certificate_id}.pdf"`);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.setHeader('Content-Length', String(pdf.length));
      res.end(pdf);
    } catch (error: any) {
      console.error('[certificates] pdf failed:', error?.message);
      res.status(500).json({ error: 'Could not render the certificate PDF.' });
    }
  });

  return router;
}
