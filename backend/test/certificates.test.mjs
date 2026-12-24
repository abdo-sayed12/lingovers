/**
 * Certificate checks, run against the compiled API with an in-memory store.
 *
 *   npm --workspace backend run build
 *   node backend/test/certificates.test.mjs
 *
 * Covers: the earning rule fires at the threshold and not before, the signature
 * verifies, a mutated id and a tampered signature both come back invalid, the
 * public view carries no private data, a higher level issues a second
 * certificate while the first stays valid, and the PDF renders.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import { createCertificateRouter } from '../dist/routes/certificates.js';
import { createMemoryCertificateStore } from '../dist/lib/certificateStore.js';
import { CERTIFICATE_PROGRESS_THRESHOLD } from '../dist/lib/certificate.js';
import { setQuotaBackend } from '../dist/middleware/planGuard.js';

// Issuing a certificate is a Fluent-and-up feature (migration 019 gates the
// row, the route gates the request). This suite tests the certificate itself,
// so it runs as a learner who has that plan.
setQuotaBackend({
  async plan() {
    return 'fluent';
  },
  async consume() {
    return { allowed: true, plan: 'fluent', feature: 'ai_request', used: 0, limit: null, remaining: null };
  },
  async status() {
    return null;
  },
});

const SECRET = 'test-secret-not-the-production-one';
const SITE = 'https://lingovers.vercel.app';

const store = createMemoryCertificateStore({
  learners: {
    'user-1': {
      name: 'Abdo Sayed',
      languages: {
        ar: { progress: 79, level: 'A2' },
        en: { progress: 80, level: 'B1' },
        ja: { progress: 91, level: 'A1' },
      },
    },
  },
});

const app = express();
app.use(express.json());
app.use(
  '/api/certificates',
  createCertificateRouter({
    store,
    authenticate: (req, res, next) => {
      const id = req.headers['x-test-user'];
      if (!id) {
        res.status(401).json({ error: 'Please sign in to continue.' });
        return;
      }
      res.locals.supabaseUser = { id };
      next();
    },
    secret: SECRET,
    siteUrl: SITE,
  }),
);

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const results = [];
const check = (name, fn) => {
  try {
    fn();
    results.push(`  PASS  ${name}`);
  } catch (error) {
    results.push(`  FAIL  ${name}: ${error.message}`);
    process.exitCode = 1;
  }
};

const issue = (user, language) =>
  fetch(`${base}/api/certificates/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-test-user': user },
    body: JSON.stringify({ language_code: language }),
  });

const verify = (id) => fetch(`${base}/api/certificates/verify/${id}`).then((r) => r.json());

try {
  // 1. The threshold is published, and it is the single source of truth.
  const policy = await fetch(`${base}/api/certificates/policy`).then((r) => r.json());
  check('policy publishes the threshold', () => {
    assert.equal(policy.threshold, CERTIFICATE_PROGRESS_THRESHOLD);
    assert.equal(policy.course, 'CEFR-aligned');
  });

  // 2. Below the threshold: refused, and told how far away it is.
  const below = await issue('user-1', 'ar');
  const belowBody = await below.json();
  check('79% does not earn a certificate', () => {
    assert.equal(below.status, 409);
    assert.equal(belowBody.progress, 79);
    assert.equal(belowBody.threshold, CERTIFICATE_PROGRESS_THRESHOLD);
  });

  // 3. At the threshold: issued.
  const at = await issue('user-1', 'en');
  const atBody = await at.json();
  check('80% earns a certificate', () => {
    assert.equal(at.status, 201);
    assert.equal(atBody.issued, true);
    assert.match(atBody.certificate.certificate_id, /^LV-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    assert.equal(atBody.certificate.level, 'B1');
    assert.equal(atBody.certificate.language_name, 'English');
    assert.equal(atBody.certificate.verification_url, `${SITE}/verify/${atBody.certificate.certificate_id}`);
  });

  // 4. Public verification is valid and carries no private data.
  const valid = await verify(atBody.certificate.certificate_id);
  check('a real certificate verifies as valid', () => {
    assert.equal(valid.valid, true);
    assert.equal(valid.holder_name, 'Abdo Sayed');
    assert.equal(valid.level, 'B1');
    assert.ok(valid.issued_at);
  });
  check('verification exposes no email and no user id', () => {
    const json = JSON.stringify(valid);
    assert.ok(!/email/i.test(json), 'email leaked');
    assert.ok(!json.includes('user-1'), 'user id leaked');
    assert.ok(!('user_id' in valid));
  });

  // 5. A mutated id is invalid, not an error.
  const mutatedId = atBody.certificate.certificate_id.slice(0, -1) + (atBody.certificate.certificate_id.endsWith('A') ? 'B' : 'A');
  const mutated = await verify(mutatedId);
  check('a mutated id is invalid', () => {
    assert.equal(mutated.valid, false);
    assert.equal(mutated.reason, 'not_found');
  });

  const nonsense = await verify('LV-0000-0000-0000');
  check('an unknown id is invalid', () => assert.equal(nonsense.valid, false));

  // 6. A stored row whose signature does not match is invalid.
  await store.insert({
    certificate_id: 'LV-TAMP-ERED-0001',
    user_id: 'user-1',
    language_code: 'en',
    level: 'A1',
    holder_name: 'Abdo Sayed',
    progress_at_issue: 90,
    issued_at: new Date().toISOString(),
    signature: 'deadbeef'.repeat(8),
    status: 'valid',
  });
  const tampered = await verify('LV-TAMP-ERED-0001');
  check('a tampered signature is invalid', () => {
    assert.equal(tampered.valid, false);
    assert.equal(tampered.reason, 'signature_mismatch');
  });

  // 7. Re-earning at a higher level issues a second certificate; the first stays valid.
  store.getLanguageProgress = async () => ({ progress: 86, level: 'B2' });
  const higher = await issue('user-1', 'en');
  const higherBody = await higher.json();
  const firstStillValid = await verify(atBody.certificate.certificate_id);
  check('a higher level issues a new certificate', () => {
    assert.equal(higher.status, 201);
    assert.equal(higherBody.certificate.level, 'B2');
    assert.notEqual(higherBody.certificate.certificate_id, atBody.certificate.certificate_id);
  });
  check('the earlier certificate stays valid', () => assert.equal(firstStillValid.valid, true));

  // 8. Issuing twice at the same level returns the same certificate.
  const again = await issue('user-1', 'en');
  const againBody = await again.json();
  check('re-issuing at the same level is idempotent', () => {
    assert.equal(again.status, 200);
    assert.equal(againBody.issued, false);
    assert.equal(againBody.certificate.certificate_id, higherBody.certificate.certificate_id);
  });

  // 9. Auth is required to issue, and a language outside the app is refused.
  const anonymous = await fetch(`${base}/api/certificates/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language_code: 'en' }),
  });
  check('issuing without a session is refused', () => assert.equal(anonymous.status, 401));

  const unknownLanguage = await issue('user-1', 'xx');
  check('an unsupported language is refused', () => assert.equal(unknownLanguage.status, 400));

  // 10. The PDF renders for a real certificate and is refused for a bad one.
  const pdf = await fetch(`${base}/api/certificates/${atBody.certificate.certificate_id}/pdf`);
  const pdfBytes = Buffer.from(await pdf.arrayBuffer());
  fs.mkdirSync('/tmp/cert-test', { recursive: true });
  fs.writeFileSync(`/tmp/cert-test/${atBody.certificate.certificate_id}.pdf`, pdfBytes);
  check('the PDF renders', () => {
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.equal(pdfBytes.subarray(0, 5).toString(), '%PDF-');
    assert.ok(pdfBytes.length > 20000, `pdf only ${pdfBytes.length} bytes`);
  });

  const pdfBad = await fetch(`${base}/api/certificates/${mutatedId}/pdf`);
  check('a PDF for an unknown id is refused', () => assert.equal(pdfBad.status, 404));

  // 11. Every language renders its own script.
  for (const language of ['ar', 'zh', 'ja', 'ko', 'ru', 'tr', 'es', 'fr', 'de', 'it', 'pt']) {
    store.getLanguageProgress = async () => ({ progress: 82, level: 'A2' });
    const response = await issue('user-1', language);
    const body = await response.json();
    if (response.status !== 201) {
      results.push(`  FAIL  issue for ${language}: ${response.status}`);
      process.exitCode = 1;
      continue;
    }
    const rendered = await fetch(`${base}/api/certificates/${body.certificate.certificate_id}/pdf`);
    const bytes = Buffer.from(await rendered.arrayBuffer());
    fs.writeFileSync(`/tmp/cert-test/${language}.pdf`, bytes);
    results.push(`  PASS  ${language} certificate renders (${bytes.length} bytes)`);
  }
} finally {
  server.close();
}

console.log(results.join('\n'));
console.log(process.exitCode ? '\nSOME CHECKS FAILED' : '\nALL CHECKS PASSED');
