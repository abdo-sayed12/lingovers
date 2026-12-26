import { Router, type Request, type Response } from 'express';
import { requireSupabaseAuth } from '../middleware/supabaseAuth.js';
import { userClient } from '../middleware/planGuard.js';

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
        instapay: '',
        vodafoneCash: process.env.EGYPT_VODAFONE_CASH || '010XXXXXXXX',
        fawry: process.env.EGYPT_FAWRY || '5078 0867 1810 6417',
        bankAccount: process.env.EGYPT_BANK_IBAN || '5078 0867 1810 6417',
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
  const plan = String(req.body?.plan || '').toLowerCase();
  const cycle = String(req.body?.cycle || 'yearly').toLowerCase();
  const method = String(req.body?.method || 'instapay').slice(0, 40);
  const reference = String(req.body?.reference || '').trim().slice(0, 120);

  if (!['flow', 'fluent', 'guardian'].includes(plan)) {
    res.status(400).json({ error: 'Invalid plan selected.' });
    return;
  }
  if (reference.length < 4) {
    res.status(400).json({ error: 'Please enter your transfer reference or sender phone number.' });
    return;
  }

  // Always compute the authoritative EGP amount server-side (never trust client amountEgp).
  const egPrices = buildPricingForCountry('EG').prices;
  const amountEgp =
    plan === 'guardian'
      ? egPrices.guardian.once
      : plan === 'fluent'
        ? cycle === 'monthly'
          ? egPrices.fluent.monthly
          : egPrices.fluent.yearly * 12
        : cycle === 'monthly'
          ? egPrices.flow.monthly
          : egPrices.flow.yearly * 12;

  // The request becomes a pending payment in public.payments, which is what
  // the owner sees in the panel. It never switches a plan on by itself.
  const db = userClient(req);
  if (!db) {
    res.status(503).json({
      error: 'تعذر تسجيل طلب التحويل دلوقتي. جرب تاني بعد لحظة.',
      error_en: 'Could not record the transfer right now. Please try again.',
    });
    return;
  }

  const { data, error } = await db.rpc('submit_payment_request', {
    p_plan: plan,
    p_cycle: cycle,
    p_method: method,
    p_reference: reference,
    p_amount: amountEgp,
    p_currency: 'EGP',
  });

  if (error) {
    const arabic = /REFERENCE_REQUIRED/.test(error.message)
      ? 'اكتب رقم عملية التحويل أو رقم الموبايل اللي حوّلت منه.'
      : 'تعذر تسجيل طلب التحويل. راجع البيانات وجرب تاني.';
    res.status(400).json({ error: arabic, error_en: error.message, code: error.message.split('\n')[0] });
    return;
  }

  res.json({
    ok: true,
    status: 'pending_verification',
    paymentId: (data as any)?.payment_id,
    reference,
    plan,
    amountEgp,
    message:
      'تم استلام طلب التحويل وسيتم تفعيل الباقة بعد مراجعة التحويل. هتلاقي الباقة متفعلة في حسابك أول ما نتأكد.',
    message_en:
      'Transfer reference received. Your plan is activated as soon as the transfer is confirmed.',
  });
});

export default router;
