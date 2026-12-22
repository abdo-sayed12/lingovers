import { Stripe } from 'stripe';

const secretKey = process.env.STRIPE_SECRET_KEY;

export const stripe = secretKey ? new Stripe(secretKey) : null;
export const hasStripe = !!stripe;

export function resolvePrice(plan: string, cycle: string): string | null {
  const normalizedPlan = plan.toLowerCase();
  const normalizedCycle = cycle.toLowerCase();

  if (normalizedPlan === 'guardian') {
    return process.env.STRIPE_PRICE_GUARDIAN || null;
  }

  if (normalizedPlan === 'flow' || normalizedPlan === 'fluent') {
    const yearlyKey = `STRIPE_PRICE_${normalizedPlan.toUpperCase()}_YEARLY`;
    const monthlyKey = `STRIPE_PRICE_${normalizedPlan.toUpperCase()}_MONTHLY`;
    const shortKey = `STRIPE_PRICE_${normalizedPlan.toUpperCase()}`;
    const candidates = normalizedCycle === 'yearly'
      ? [process.env[yearlyKey], process.env[shortKey]]
      : [process.env[monthlyKey], process.env[shortKey]];
    return candidates.find((value): value is string => !!value) || null;
  }

  return null;
}
