# LingoVerse Payments & Subscriptions Report (Section E)

- **Branch**: `audit-fixes`
- **Date**: 2026-12-23

## Supported Payment Gateways Strategy
1. **Stripe (Implemented — Primary Global Gateway)**: 2.9% + $0.30, supports recurring subscriptions (`Flow`, `Fluent`), one-time lifetime (`Guardian`), promo codes, Billing Portal, and signed webhooks.
2. **Paymob / Fawry / Kashier (MENA / Egypt Expansion Path)**: Recommended modular add-on (`backend/src/routes/payments/paymob.ts` with HMAC-SHA512 verification) for local Egyptian cards, Meeza, and Vodafone Cash.
3. **Zoneless / BTCPay Server (Crypto / Zero-Fee Alternative)**: Optional self-hosted USDC/BTC checkout invoking the exact same Supabase `subscriptions` + `profiles.plan` updater.

## Implemented Real Stripe Lifecycle (`backend/src/routes/stripe.ts`)
1. **Checkout Session Creation (`POST /api/stripe/checkout`)**:
   - Protected by `requireSupabaseAuth` + `billingLimiter` (10 req/min).
   - Validates plan (`flow`, `fluent`, `guardian`) and cycle (`monthly`, `yearly`).
   - Resolves `STRIPE_PRICE_*` env vars via `resolvePrice()`.
   - Uses `mode: 'payment'` for `guardian` (lifetime) and `mode: 'subscription'` for `flow`/`fluent`.
   - Attaches `client_reference_id: user.id` and `metadata: { plan, cycle, user_id }`.
   - Gracefully returns `{ mode: 'demo', url: '#demo-checkout' }` when Stripe keys are not yet configured, displaying a clear UI banner instead of failing silently.
2. **Billing Customer Portal (`POST /api/stripe/portal`)**:
   - Looks up `stripe_customer_id` from `subscriptions` for the authenticated user and opens Stripe Billing Portal so users can upgrade, downgrade, or cancel self-serve.
3. **Signed Webhook Handler (`POST /api/stripe/webhook`)**:
   - Mounted with `express.raw({ type: 'application/json' })` before JSON body parsing.
   - Enforces `stripe.webhooks.constructEvent(req.body, signature, STRIPE_WEBHOOK_SECRET)` — rejects unsigned requests with HTTP `400` (and `503` in production if unconfigured).
   - **`checkout.session.completed`**: Upserts `subscriptions` (`status: 'active'`) and upgrades `profiles.plan`.
   - **`customer.subscription.updated` / `customer.subscription.deleted`**: Syncs subscription status; automatically downgrades `profiles.plan` to `'spark'` when status is no longer `active`/`trialing`.
   - **`invoice.payment_failed`**: Marks subscription `past_due` and downgrades `profiles.plan` to `'spark'`.

## Stripe Test Card Verification Protocol (Once Live/Test Keys Are Added)
Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_PRICE_FLOW_MONTHLY`, `STRIPE_PRICE_FLOW_YEARLY`, `STRIPE_PRICE_FLUENT_MONTHLY`, `STRIPE_PRICE_FLUENT_YEARLY`, `STRIPE_PRICE_GUARDIAN` to `backend/.env` and Vercel `lingovers-api`, then run:
- `stripe listen --forward-to localhost:4000/api/stripe/webhook`
- **Success**: `4242 4242 4242 4242` → verify `profiles.plan` updates to `flow`/`fluent`/`guardian`.
- **Declined**: `4000 0000 0000 0002` → verify checkout shows decline and plan remains `spark`.
- **3D Secure**: `4000 0025 0000 3155` → verify 3DS modal completes and webhook fires.
- **Cancel / Payment Failed**: trigger `stripe trigger customer.subscription.deleted` and `stripe trigger invoice.payment_failed` → verify downgrade to `spark`.

## Executive Summary
The end-to-end Stripe Checkout, Customer Portal, and Webhook lifecycle (including automatic downgrade on cancellation and payment failure) is production-ready in `backend/src/routes/stripe.ts`, waiting only for Stripe dashboard keys & Price IDs to flip from Demo Mode to Live Mode.
