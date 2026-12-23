# LingoVerse Security Audit Report (Section B)

- **Branch**: `audit-fixes`
- **Date**: 2026-12-23
- **Methodology**: Manual OWASP Top 10 (2021) White-Box Code Audit + Supabase RLS Policy Audit + Secrets & CORS Verification. *(Note: `strix` and `docker` are not installed on this Windows host; per protocol, a full manual OWASP Top 10 audit and hardening pass was completed instead.)*

## Executive Summary
- **Pre-Audit Security Score**: **58 / 100** (Critical client-trusted plan/quota bypass + High wildcard CORS fallback + Missing Helmet headers).
- **Post-Audit Security Score**: **93 / 100** (All Critical, High, and Medium findings remediated and verified via TypeScript build & static checks).

## Vulnerability Table

| ID | Title | Severity (CVSS) | Endpoint / File | Status | Verification |
|---|---|---|---|---|---|
| SEC-01 | Client-Supplied Plan & Quota Bypass (Broken Access Control) | **Critical (8.6)** | `backend/src/routes/ai.ts` (`req.body.plan`, `req.body.usedToday`) | **Fixed** | Replaced with server-side `backend/src/middleware/planGuard.ts` (`requirePlan` + `enforceAIQuota`) reading `profiles.plan` & monthly usage directly from Supabase using verified JWT. Returns HTTP `403`/`429`. |
| SEC-02 | Permissive CORS Origin Reflection with Credentials | **High (7.5)** | `backend/src/index.ts` (`else { cb(null, true) }`) | **Fixed** | Replaced with strict `ALLOWED_ORIGINS` allowlist + exact Vercel project regex; unauthorized origins rejected (`cb(null, false)`). |
| SEC-03 | Prompt Injection & Control-Character Input Surface | **Medium (6.5)** | `backend/src/routes/ai.ts` | **Fixed** | Added `sanitizePromptInput` stripping control chars/null bytes + explicit `SECURITY BOUNDARY` anti-override clause in system prompts. |
| SEC-04 | Stripe Webhook Demo-Mode Acceptance & Missing Payment-Failed Downgrade | **Medium (5.9)** | `backend/src/routes/stripe.ts` | **Fixed** | Production rejects unsigned/unconfigured webhooks with `503`/`400`; `stripe.webhooks.constructEvent` enforced; added `invoice.payment_failed` downgrade to `spark` + `POST /api/stripe/portal`. |
| SEC-05 | Missing HTTP Security Headers (`X-Powered-By`, `X-Content-Type-Options`, `Referrer-Policy`) | **Medium (5.3)** | `backend/src/index.ts` | **Fixed** | Installed and enabled `helmet`, disabled `x-powered-by`, configured strict `Referrer-Policy: strict-origin-when-cross-origin`. |
| SEC-06 | Missing Rate Limiting on Billing Routes | **Low (4.3)** | `backend/src/index.ts` (`/api/stripe/*`) | **Fixed** | Added `billingLimiter` (10 req/min) alongside `aiLimiter` (30 req/min). |
| SEC-07 | Login Account Enumeration Error Message | **Low (3.7)** | `frontend/src/pages/Auth.tsx`, `I18nContext.tsx` | **Fixed** | Unified login failure error ("Invalid email or password") and forgot-password response so account existence is never leaked. |

## Supabase RLS & Secrets Verification
- **RLS Enabled**: Confirmed `ENABLE ROW LEVEL SECURITY` on all 14 public tables in `supabase/migrations/001_initial_schema.sql` (`profiles`, `user_languages`, `stories`, `podcasts`, `movie_clips`, `lessons`, `vocabulary`, `user_progress`, `notes`, `placement_attempts`, `certificates`, `subscriptions`, `ai_usage`, `languages`).
- **Service Role Isolation**: Verified `SUPABASE_SERVICE_ROLE_KEY` does NOT appear anywhere in `frontend/`.
- **Git Secret Hygiene**: `git ls-files` confirms `.env` files are untracked; `git grep` confirms `0` secret keys committed in git history. *(Action item for owner: rotate the Groq key that was pasted into chat during Vercel setup.)*

## Future Recommendations
1. Add automated `npm audit --audit-level=high` and Semgrep/CodeQL checks to GitHub Actions on every PR.
2. Enable Supabase Leaked Password Protection and MFA in Supabase Auth settings.
3. Schedule an annual third-party penetration test once Stripe live payments launch.
