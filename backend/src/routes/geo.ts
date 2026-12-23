import { Router, type Request, type Response } from 'express';
import { requireSupabaseAuth, getSupabaseUser } from '../middleware/supabaseAuth.js';
import { adminSupabase } from '../lib/supabase.js';

const router = Router();

const EUROZONE = new Set([
  'AT', 'BE', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
]);

export interface GeoPricingPayload {
  country: string;
  countryName: string;
  currency: 'EGP' | 'EUR' | 'USD';
  symbol: string;
  isEgypt: boolean;
  prices: {
    spark: { monthly: number; yearly: number };
    flow: { monthly: number; yearly: number };
    fluent: { monthly: number; yearly: number };
    guardian: { once: number };
  };
  egyptPaymentInfo?: {
    instapay: string;
    vodafoneCash: string;
    fawry: string;
    bankAccount: string;
    whatsapp: string;
  };
}

function buildPricingForCountry(countryCode: string, countryName?: string): GeoPricingPayload {
  const cc = (countryCode || 'US').toUpperCase();

  if (cc === 'EG') {
    return {
      country: 'EG',
      countryName: countryName || 'Egypt',
      currency: 'EGP',
      symbol: 'ج.م',
      isEgypt: true,
      prices: {
        spark: { monthly: 0, yearly: 0 },
        flow: { monthly: 120, yearly: 75 },
        fluent: { monthly: 250, yearly: 175 },
        guardian: { once: 2499 },
      },
      egyptPaymentInfo: {
        instapay: process.env.EGYPT_INSTAPAY || 'your-handle@instapay',
        vodafoneCash: process.env.EGYPT_VODAFONE_CASH || '010XXXXXXXX',
        fawry: process.env.EGYPT_FAWRY || 'Fawry Account / Wallet',
        bankAccount: process.env.EGYPT_BANK_IBAN || 'EGXX XXXX XXXX XXXX',
        whatsapp: process.env.EGYPT_WHATSAPP || '',
      },
    };
  }

  if (EUROZONE.has(cc)) {
    return {
      country: cc,
      countryName: countryName || 'Europe',
      currency: 'EUR',
      symbol: '€',
      isEgypt: false,
      prices: {
        spark: { monthly: 0, yearly: 0 },
        flow: { monthly: 4.49, yearly: 2.79 },
        fluent: { monthly: 8.99, yearly: 6.49 },
        guardian: { once: 89 },
      },
    };
  }

  return {
    country: cc,
    countryName: countryName || 'Global',
    currency: 'USD',
    symbol: '$',
    isEgypt: false,
    prices: {
      spark: { monthly: 0, yearly: 0 },
      flow: { monthly: 4.99, yearly: 2.99 },
      fluent: { monthly: 9.99, yearly: 6.99 },
      guardian: { once: 99 },
    },
  };
}

/**
 * GET /api/geo/pricing
 * Detects real visitor country from Vercel/Cloudflare IP headers (0ms, free),
 * with automatic fallback to ipwho.is when running locally.
 */
router.get('/pricing', async (req: Request, res: Response) => {
  const headerCountry =
    (req.headers['x-vercel-ip-country'] as string) ||
    (req.headers['cf-ipcountry'] as string) ||
    '';

  if (headerCountry && headerCountry !== 'XX') {
    res.json(buildPricingForCountry(headerCountry));
    return;
  }

  // Extract real client IP from X-Forwarded-For or socket
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const isPrivate =
    !forwarded ||
    forwarded === '::1' ||
    forwarded.startsWith('127.') ||
    forwarded.startsWith('192.168.') ||
    forwarded.startsWith('10.');

  try {
    const lookupUrl = isPrivate ? 'https://ipwho.is/' : `https://ipwho.is/${encodeURIComponent(forwarded)}`;
    const r = await fetch(lookupUrl, { signal: AbortSignal.timeout(3500) });
    if (r.ok) {
      const data: any = await r.json();
      if (data?.success && data?.country_code) {
        res.json(buildPricingForCountry(data.country_code, data.country));
        return;
      }
    }
  } catch {
    // Fall back cleanly to USD if geo lookup times out
  }

  res.json(buildPricingForCountry('US', 'Global'));
});

/**
 * POST /api/geo/egypt-payment
 * Records a zero-commission local Egyptian payment submission (InstaPay / Fawry / Vodafone Cash / Bank Transfer)
 * for manual/instant admin verification.
 */
router.post('/egypt-payment', requireSupabaseAuth, async (req: Request, res: Response) => {
  const user = getSupabaseUser(res);
  const plan = String(req.body?.plan || '').toLowerCase();
  const cycle = String(req.body?.cycle || 'yearly').toLowerCase();
  const method = String(req.body?.method || 'instapay').slice(0, 40);
  const reference = String(req.body?.reference || '').trim().slice(0, 120);
  const amountEgp = Number(req.body?.amountEgp) || 0;

  if (!['flow', 'fluent', 'guardian'].includes(plan)) {
    res.status(400).json({ error: 'Invalid plan selected.' });
    return;
  }
  if (reference.length < 4) {
    res.status(400).json({ error: 'Please enter your transfer reference or sender phone number.' });
    return;
  }

  const detail = `EGYPT_PAYMENT_PENDING | plan=${plan} | cycle=${cycle} | method=${method} | amount=${amountEgp} EGP | ref=${reference}`;
  if (adminSupabase) {
    await adminSupabase.from('activity_log').insert({
      user_id: user.id,
      action: 'egypt_payment_request',
      xp: 0,
      detail,
    });
  }

  res.json({
    ok: true,
    status: 'pending_verification',
    reference,
    plan,
    amountEgp,
    message: 'Payment reference received! Your plan will be activated as soon as the transfer is confirmed.',
  });
});

export default router;
