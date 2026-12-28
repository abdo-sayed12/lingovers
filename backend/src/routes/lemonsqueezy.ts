import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { adminSupabase } from '../lib/supabase.js';
import { getSupabaseUser, requireSupabaseAuth } from '../middleware/supabaseAuth.js';

const router = Router();

function getLemonConfig() {
  return {
    apiKey: (process.env.LEMONSQUEEZY_API_KEY || '').trim(),
    storeId: (process.env.LEMONSQUEEZY_STORE_ID || '').trim(),
    webhookSecret: (process.env.LEMONSQUEEZY_WEBHOOK_SECRET || '').trim(),
  };
}

export function hasLemonSqueezy(): boolean {
  const { apiKey, storeId } = getLemonConfig();
  return Boolean(apiKey && storeId);
}

function resolveVariantId(plan: string, cycle: string): string | null {
  const p = plan.toUpperCase();
  const c = cycle.toUpperCase();
  if (p === 'GUARDIAN') {
    return (process.env.LEMONSQUEEZY_VARIANT_GUARDIAN || '').trim() || null;
  }
  if (p === 'FLOW' || p === 'FLUENT') {
    const specific = process.env[`LEMONSQUEEZY_VARIANT_${p}_${c}`];
    const fallback = process.env[`LEMONSQUEEZY_VARIANT_${p}`];
    return (specific || fallback || '').trim() || null;
  }
  return null;
}

/**
 * POST /api/lemonsqueezy/checkout
 * Creates a live Lemon Squeezy hosted checkout URL for international users (USD / EUR / global cards).
 */
router.post('/checkout', requireSupabaseAuth, async (req: Request, res: Response) => {
  const user = getSupabaseUser(res);
  const plan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : '';
  const cycle = typeof req.body?.cycle === 'string' ? req.body.cycle.toLowerCase() : 'yearly';

  if (!['flow', 'fluent', 'guardian'].includes(plan)) {
    res.status(400).json({ error: 'Choose a valid paid plan (flow, fluent, or guardian).' });
    return;
  }

  const { apiKey, storeId } = getLemonConfig();
  if (!apiKey || !storeId) {
    if (process.env.NODE_ENV === 'production') {
      res.status(503).json({ error: 'Lemon Squeezy checkout is not configured on this server.' });
      return;
    }
    res.json({ url: '#demo-lemonsqueezy', mode: 'demo' });
    return;
  }

  const variantId = resolveVariantId(plan, cycle);
  if (!variantId) {
    res.status(500).json({ error: `Lemon Squeezy Variant ID is not configured for ${plan}/${cycle}.` });
    return;
  }

  const frontendUrl = (process.env.FRONTEND_URL || 'https://lingovers.vercel.app').replace(/\/+$/, '');

  try {
    const resp = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        data: {
          type: 'checkouts',
          attributes: {
            checkout_data: {
              email: user.email || undefined,
              custom: {
                user_id: user.id,
                plan,
                cycle,
              },
            },
            product_options: {
              redirect_url: `${frontendUrl}/app?payment=success`,
              receipt_button_text: 'Open LingoVerse',
              receipt_link_url: `${frontendUrl}/app`,
            },
          },
          relationships: {
            store: { data: { type: 'stores', id: storeId } },
            variant: { data: { type: 'variants', id: variantId } },
          },
        },
      }),
    });

    const data: any = await resp.json().catch(() => ({}));
    const checkoutUrl = data?.data?.attributes?.url;
    if (!resp.ok || !checkoutUrl) {
      console.error('Lemon Squeezy checkout error:', resp.status, data);
      res.status(502).json({ error: 'Could not create Lemon Squeezy checkout session.' });
      return;
    }

    res.json({ url: checkoutUrl, mode: 'live', provider: 'lemonsqueezy' });
  } catch (err) {
    console.error('Lemon Squeezy request failed:', err);
    res.status(502).json({ error: 'Could not reach Lemon Squeezy API.' });
  }
});

/**
 * POST /api/lemonsqueezy/webhook
 * Mounted with express.raw() before express.json().
 * Verifies HMAC-SHA256 X-Signature using crypto.timingSafeEqual and syncs Supabase subscriptions + profiles.plan.
 */
export async function handleLemonSqueezyWebhook(req: Request, res: Response) {
  const { webhookSecret } = getLemonConfig();
  if (!webhookSecret) {
    res.status(503).json({ error: 'LEMONSQUEEZY_WEBHOOK_SECRET is not configured.' });
    return;
  }

  const signature = String(req.headers['x-signature'] || '').trim();
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''));
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(400).send('Invalid Lemon Squeezy webhook signature.');
    return;
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    res.status(400).send('Invalid JSON payload.');
    return;
  }

  const eventName = String(payload?.meta?.event_name || '');
  const custom = payload?.meta?.custom_data || {};
  const userId = String(custom.user_id || '');
  const plan = String(custom.plan || 'fluent').toLowerCase();
  const attrs = payload?.data?.attributes || {};
  const subOrOrderId = String(payload?.data?.id || '');

  if (adminSupabase && userId) {
    if (eventName === 'order_created' || eventName === 'subscription_created' || eventName === 'subscription_payment_success') {
      await adminSupabase.from('subscriptions').upsert({
        user_id: userId,
        stripe_customer_id: `ls_cust_${attrs.customer_id || userId}`,
        stripe_subscription_id: `ls_${subOrOrderId}`,
        plan,
        status: 'active',
      });
      await adminSupabase.from('profiles').update({ plan }).eq('id', userId);
    } else if (eventName === 'subscription_updated') {
      const status = String(attrs.status || 'active');
      const isActive = status === 'active' || status === 'on_trial';
      await adminSupabase
        .from('subscriptions')
        .update({ status })
        .eq('stripe_subscription_id', `ls_${subOrOrderId}`);
      if (!isActive) {
        await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', userId);
      }
    } else if (eventName === 'subscription_cancelled' || eventName === 'subscription_expired' || eventName === 'subscription_payment_failed') {
      await adminSupabase
        .from('subscriptions')
        .update({ status: eventName })
        .eq('stripe_subscription_id', `ls_${subOrOrderId}`);
      await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', userId);
    }
  }

  res.json({ received: true, event: eventName });
}

router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Lemon Squeezy route error:', error);
  res.status(500).json({ error: 'Lemon Squeezy integration error.' });
});

export default router;
