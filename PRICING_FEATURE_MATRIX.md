# LingoVerse Pricing & Feature Allocation Matrix (Section D.4)

## Plan Tier Matrix

| Feature / Limit | Spark (Free) | Flow ($2.99/mo yr · $4.99/mo) | Fluent ($6.99/mo yr · $9.99/mo) | Guardian ($99 Lifetime) | Circle (Family — 5 seats, $11.99/mo) | Campus (Schools — custom/seat) |
|---|---|---|---|---|---|---|
| **Languages Included** | 2 languages | All 12 languages | All 12 languages | All 12 languages | All 12 languages | All 12 languages |
| **CEFR Levels** | A0 – A1 | A0 – B1 | A0 – C1 | A0 – C1 | A0 – C1 | A0 – C1 |
| **AI Calls / Month (DB Enforced)** | **0** | **20 / month** | **Unlimited** (Fair Use) | **Unlimited** (Fair Use) | **Unlimited** per member | **Unlimited** + Teacher Controls |
| **AI Writing & Speaking Checks** | Locked (`PRO`) | Up to 20/mo | Unlimited | Unlimited | Unlimited | Unlimited |
| **AI Multilingual Tutor & Roleplay** | Locked (`PRO`) | Locked (Upgrade to Fluent) | Unlimited | Unlimited | Unlimited | Unlimited |
| **Reading Library & Podcasts** | Starter stories (5 min/day audio) | Unlimited | Unlimited | Unlimited | Unlimited | Unlimited |
| **Movie Clips & Shadowing** | Preview only | Included | Included | Included | Included | Included |
| **SRS Vocabulary Deck** | Up to 50 words | Unlimited | Unlimited | Unlimited | Unlimited | Unlimited |
| **CEFR Progress Certificate** | In-app completion card only | Downloadable certificate | Verifiable certificate (public `/verify` page + signature) | Verifiable certificate | Verifiable certificate | Verifiable + Institutional Seal |
| **YouTube Importer (Roadmap)** | No | 3 imports/mo | Unlimited | Unlimited | Unlimited | Unlimited |
| **Exam Simulators (Roadmap)** | No | 1 mock/mo | Unlimited | Unlimited | Unlimited | Unlimited + Class Analytics |
| **Offline PWA Packs (Roadmap)** | No | No | Yes | Yes | Yes | Yes |

## Commercial Rationale for AI Quotas
- **Spark (`0` AI calls)**: Zero variable LLM cost on free users; users experience the full UI, placement test, starter stories, and SRS, creating a natural upgrade trigger when clicking AI Tutor/Writing/Speaking.
- **Flow (`20` AI calls/mo)**: Healthy gross margin (>75%) at $2.99/mo while letting casual learners experience AI Writing & Speaking feedback.
- **Fluent (`Unlimited` Fair Use, 30 req/min rate limit)**: Flagship ARPU driver; 3-provider failover (`OpenAI → Gemini → Groq`) keeps unit cost low while ensuring 99.9% uptime.
- **Guardian (`$99` one-time)**: Upfront cash-flow booster for early adopters; routes primarily through cost-efficient Gemini/Groq failover tiers.

## Certificate ladder (migration 021)

The certificate is not one thing, so the table names the three tiers the code
now enforces:

- **Spark** — a completion card inside the app. Real progress, nothing to show
  outside it, and no certificate row is created.
- **Flow** — a completion certificate the learner downloads and shows. It is
  not published: `is_public = false`, no public verification link.
- **Fluent / Guardian** — the verifiable certificate: signed, and checkable by
  anyone at `/verify/<certificate_id>`.

`plans.certificate_tier` holds the tier and the database stamps
`certificates.verification_tier` on every row from the plan in force, so a Flow
learner cannot end up with a publicly verifiable row. Certificates issued
before 021 stay `verifiable`.

## Executive Summary
All server-side AI endpoints now enforce this exact quota structure (`Spark: 0`, `Flow: 20/mo`, `Fluent/Guardian: unlimited`) via `backend/src/middleware/planGuard.ts` backed by Supabase `profiles.plan` and `activity_log`.
