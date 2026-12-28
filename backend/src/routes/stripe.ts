import { Router, type NextFunction, type Request, type Response } from 'express';
import { hasStripe, resolvePrice, stripe } from '../lib/stripe.js';
import { adminSupabase } from '../lib/supabase.js';
import { getSupabaseUser, requireSupabaseAuth } from '../middleware/supabaseAuth.js';

const router = Router();

router.post('/checkout', requireSupabaseAuth, async (req: Request, res: Response) => {
  const user = getSupabaseUser(res);
  const plan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : '';
  const cycle = typeof req.body?.cycle === 'string' ? req.body.cycle.toLowerCase() : 'monthly';

  if (!['flow', 'fluent', 'guardian'].includes(plan)) {
    res.status(400).json({ error: 'Choose a valid paid plan.' });
    return;
  }

  if (!hasStripe || !stripe) {
    if (process.env.NODE_ENV === 'production') {
      res.status(503).json({ error: 'Stripe checkout is not configured on this server.' });
      return;
    }
    res.json({ url: '#demo-checkout', mode: 'demo' });
    return;
  }

  const priceId = resolvePrice(plan, cycle);
  if (!priceId) {
    res.status(500).json({ error: `Stripe price is not configured for ${plan}/${cycle}.` });
    return;
  }

  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const isLifetime = plan === 'guardian';

  try {
    const session = await stripe.checkout.sessions.create({
      mode: isLifetime ? 'payment' : 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${frontendUrl}/app?payment=success`,
      cancel_url: `${frontendUrl}/pricing?payment=cancelled`,
      customer_email: user.email,
      client_reference_id: user.id,
      allow_promotion_codes: true,
      metadata: { plan, cycle, user_id: user.id },
      ...(isLifetime ? {} : { subscription_data: { metadata: { plan, cycle, user_id: user.id } } }),
    });
    res.json({ url: session.url, mode: 'live' });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    res.status(502).json({ error: 'Could not create a checkout session. Check your Stripe configuration.' });
  }
});

router.post('/portal', requireSupabaseAuth, async (_req: Request, res: Response) => {
  const user = getSupabaseUser(res);
  if (!hasStripe || !stripe || !adminSupabase) {
    res.status(503).json({ error: 'Billing portal is unavailable until Stripe is configured.' });
    return;
  }

  try {
    const { data } = await adminSupabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data?.stripe_customer_id) {
      res.status(404).json({ error: 'No active Stripe customer found for this account.' });
      return;
    }

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const portal = await stripe.billingPortal.sessions.create({
      customer: data.stripe_customer_id,
      return_url: `${frontendUrl}/app/settings`,
    });
    res.json({ url: portal.url });
  } catch (error) {
    console.error('Stripe portal error:', error);
    res.status(502).json({ error: 'Could not open billing portal.' });
  }
});

export async function handleStripeWebhook(req: Request, res: Response) {
  if (!hasStripe || !stripe) {
    if (process.env.NODE_ENV === 'production') {
      res.status(503).json({ error: 'Stripe is not configured.' });
      return;
    }
    res.json({ received: true, mode: 'demo' });
    return;
  }
  const signature = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    res.status(400).send('Webhook signature or secret is missing.');
    return;
  }

  try {
    const event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        const userId = session.client_reference_id || session.metadata?.user_id;
        const plan = session.metadata?.plan || 'fluent';
        if (adminSupabase && userId) {
          await adminSupabase.from('subscriptions').upsert({
            user_id: userId,
            stripe_customer_id: session.customer,
            stripe_subscription_id: session.subscription || `one_time_${session.id}`,
            plan,
            status: 'active',
          });
          await adminSupabase.from('profiles').update({ plan }).eq('id', userId);
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const userId = subscription.metadata?.user_id;
        const isActive = subscription.status === 'active' || subscription.status === 'trialing';
        if (adminSupabase && userId) {
          await adminSupabase
            .from('subscriptions')
            .update({ status: subscription.status })
            .eq('stripe_subscription_id', subscription.id);
          if (!isActive) {
            await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', userId);
          }
        }
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subId = invoice.subscription;
        if (adminSupabase && subId) {
          const { data: sub } = await adminSupabase
            .from('subscriptions')
            .update({ status: 'past_due' })
            .eq('stripe_subscription_id', subId)
            .select('user_id')
            .maybeSingle();
          if (sub?.user_id) {
            await adminSupabase.from('profiles').update({ plan: 'spark' }).eq('id', sub.user_id);
          }
        }
        break;
      }
      default:
        break;
    }
    res.json({ received: true });
  } catch (error) {
    console.error('Webhook verification failed:', error);
    res.status(400).send('Webhook Error: invalid signature.');
  }
}

router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Stripe route error:', error);
  res.status(500).json({ error: 'Stripe integration error.' });
});

export default router;
