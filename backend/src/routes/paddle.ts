import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { adminSupabase } from '../lib/supabase.js';
import { getSupabaseUser, requireSupabaseAuth } from '../middleware/supabaseAuth.js';

const router = Router();

function getPaddleConfig() {
  const env = (process.env.PADDLE_ENV || 'live').toLowerCase() === 'sandbox' ? 'sandbox' : 'live';
  const apiBase = env === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
  return {
    env,
    apiBase,
    apiKey: (process.env.PADDLE_API_KEY || '').trim(),
    clientToken: (process.env.PADDLE_CLIENT_TOKEN || '').trim(),
    webhookSecret: (process.env.PADDLE_WEBHOOK_SECRET || '').trim(),
  };
}

export function hasPaddle(): boolean {
  return Boolean(getPaddleConfig().apiKey);
}

function resolvePaddlePriceId(plan: string, cycle: string): string | null {
  const p = plan.toUpperCase();
  const c = cycle.toUpperCase();
  if (p === 'GUARDIAN') {
    return (process.env.PADDLE_PRICE_GUARDIAN || '').trim() || null;
  }
  if (p === 'FLOW' || p === 'FLUENT') {
    const specific = process.env[`PADDLE_PRICE_${p}_${c}`];
    const fallback = process.env[`PADDLE_PRICE_${p}`];
    return (specific || fallback || '').trim() || null;
  }
  return null;
}

/**
 * POST /api/paddle/checkout
 * Creates a real Paddle Billing v2 Transaction and returns its hosted checkout URL
 * (plus transactionId & clientToken for optional Paddle.js overlay).
 */
router.post('/checkout', requireSupabaseAuth, async (req: Request, res: Response) => {
  const user = getSupabaseUser(res);
  const plan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : '';
  const cycle = typeof req.body?.cycle === 'string' ? req.body.cycle.toLowerCase() : 'yearly';

  if (!['flow', 'fluent', 'guardian'].includes(plan)) {
    res.status(400).json({ error: 'Choose a valid paid plan (flow, fluent, or guardian).' });
    return;
  }

  const { apiKey, apiBase, env, clientToken } = getPaddleConfig();
  if (!apiKey) {
    res.json({ url: '#demo-paddle', mode: 'demo', provider: 'paddle' });
    return;
  }

  const priceId = resolvePaddlePriceId(plan, cycle);
  if (!priceId) {
    res.status(500).json({ error: `Paddle Price ID is not configured for ${plan}/${cycle}.` });
    return;
  }

  const frontendUrl = (process.env.FRONTEND_URL || 'https://lingovers.vercel.app').replace(/\/+$/, '');

  try {
    const resp = await fetch(`${apiBase}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        custom_data: {
          user_id: user.id,
          plan,
          cycle,
          email: user.email || '',
        },
        checkout: {
          url: `${frontendUrl}/pricing`,
        },
      }),
    });

    const data: any = await resp.json().catch(() => ({}));
    const txn = data?.data;
    const checkoutUrl = txn?.checkout?.url;

    if (!resp.ok || !txn?.id) {
      console.error('Paddle transaction error:', resp.status, data);
      res.status(502).json({ error: data?.error?.detail || 'Could not create Paddle checkout transaction.' });
      return;
    }

    res.json({
      url: checkoutUrl || `${frontendUrl}/pricing?_ptxn=${txn.id}`,
      transactionId: txn.id,
      clientToken,
      environment: env,
      mode: 'live',
      provider: 'paddle',
    });
  } catch (err) {
    console.error('Paddle API request failed:', err);
    res.status(502).json({ error: 'Could not reach Paddle API.' });
  }
});

/**
 * POST /api/paddle/webhook
 * Verifies Paddle Billing v2 `Paddle-Signature` header (`ts=...;h1=...`) using HMAC-SHA256
 * with timingSafeEqual and updates Supabase `subscriptions` + `profiles.plan`.
 */
export async function handlePaddleWebhook(req: Request, res: Response) {
  const { webhookSecret } = getPaddleConfig();
  if (!webhookSecret) {
    res.status(503).json({ error: 'PADDLE_WEBHOOK_SECRET is not configured.' });
    return;
  }

  const sigHeader = String(req.headers['paddle-signature'] || '');
  const parts = Object.fromEntries(
    sigHeader.split(';').map((seg) => {
      const idx = seg.indexOf('=');
      return idx > 0 ? [seg.slice(0, idx).trim(), seg.slice(idx + 1).trim()] : ['', ''];
    }),
  );
  const ts = parts.ts || '';
  const h1 = parts.h1 || '';
  if (!ts || !h1) {
    res.status(400).send('Missing Paddle-Signature header.');
    return;
  }

  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
  const signedPayload = `${ts}:${rawBody}`;
  const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');

  const sigBuf = Buffer.from(h1, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(400).send('Invalid Paddle webhook signature.');
    return;
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    res.status(400).send('Invalid JSON payload.');
    return;
  }

  const eventType = String(event?.event_type || '');
  const data = event?.data || {};
  const custom = data?.custom_data || {};
  const userId = String(custom.user_id || '');
  const plan = String(custom.plan || 'fluent').toLowerCase();
  const entityId = String(data?.subscription_id || data?.id || '');
  const customerId = String(data?.customer_id || userId);

  if (adminSupabase && userId) {
    if (
      eventType === 'transaction.completed' ||
      eventType === 'subscription.activated' ||
      eventType === 'subscription.created'
    ) {
      await adminSupabase.from('subscriptions').upsert({
        user_id: userId,
        stripe_customer_id: `paddle_${customerId}`,
        stripe_subscription_id: `paddle_${entityId}`,
        plan,
        status: 'active',
      });
      await adminSupabase.from('profiles').update({ plan }).eq('id', userId);
    } else if (eventType === 'subscription.updated') {
      const status = String(data?.status || 'active');
      const isActive = status === 'active' || status === 'trialing';
      await adminSupabase
        .from('subscriptions')
        .update({ status })
        .eq('stripe_subscription_id', `paddle_${entityId}`);
      if (!isActive) {
        await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', userId);
      }
    } else if (
      eventType === 'subscription.canceled' ||
      eventType === 'subscription.past_due' ||
      eventType === 'transaction.payment_failed'
    ) {
      await adminSupabase
        .from('subscriptions')
        .update({ status: eventType })
        .eq('stripe_subscription_id', `paddle_${entityId}`);
      await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', userId);
    }
  }

  res.json({ received: true, event: eventType });
}

router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Paddle route error:', error);
  res.status(500).json({ error: 'Paddle integration error.' });
});

export default router;
