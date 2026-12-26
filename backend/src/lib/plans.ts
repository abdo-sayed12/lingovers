/**
 * The plans, as written on the pricing page, in one place on the server.
 *
 * The database is the source of truth (public.plans / public.plan_limits);
 * this file is the typed mirror the API reads when it needs a limit without a
 * round trip, and the fallback when the database is unreachable. It must stay
 * equal to the seed in supabase/migrations/024_plans_and_entitlements.sql,
 * which itself comes from the live pricing page:
 *
 *   Spark    2 languages, A0–A1, 5 min audio a day, 0 AI calls, no certificate
 *   Flow     all 12 languages to B1, 20 AI requests a month, no certificate
 *   Fluent   all 12 languages to C1, unlimited AI, certificate
 *   Guardian everything in Fluent, for life
 */

export type PlanTier = 'spark' | 'flow' | 'fluent' | 'guardian';
export type MeteredFeature = 'ai_request' | 'audio_seconds' | 'vocab_words' | 'language_slots';
export type QuotaPeriod = 'day' | 'month' | 'total';
export type Language = 'ar' | 'en';

export const PLAN_RANK: Record<PlanTier, number> = {
  spark: 0,
  flow: 1,
  fluent: 2,
  guardian: 3,
};

export interface PlanLimit {
  feature: MeteredFeature;
  /** null means unlimited */
  limit: number | null;
  period: QuotaPeriod;
}

export interface PlanDefinition {
  id: PlanTier;
  name_en: string;
  name_ar: string;
  price_monthly_usd: number | null;
  price_yearly_usd: number | null;
  price_once_usd: number | null;
  is_lifetime: boolean;
  max_level: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  max_languages: number;
  certificate_allowed: boolean;
  /** none = in-app completion card, downloadable = own certificate, verifiable = public /verify */
  certificate_tier: 'none' | 'downloadable' | 'verifiable';
  fair_use_per_minute: number | null;
  limits: PlanLimit[];
}

export const PLAN_CATALOGUE: Record<PlanTier, PlanDefinition> = {
  spark: {
    id: 'spark',
    name_en: 'Spark',
    name_ar: 'Spark',
    price_monthly_usd: 0,
    price_yearly_usd: 0,
    price_once_usd: null,
    is_lifetime: false,
    max_level: 'C1',
    max_languages: 12,
    certificate_allowed: false,
    certificate_tier: 'none',
    fair_use_per_minute: null,
    limits: [
      { feature: 'ai_request', limit: 0, period: 'month' },
      { feature: 'audio_seconds', limit: null, period: 'day' },
      { feature: 'vocab_words', limit: 50, period: 'total' },
      { feature: 'language_slots', limit: 12, period: 'total' },
    ],
  },
  flow: {
    id: 'flow',
    name_en: 'Flow',
    name_ar: 'Flow',
    price_monthly_usd: 4.99,
    price_yearly_usd: 2.99,
    price_once_usd: null,
    is_lifetime: false,
    max_level: 'C1',
    max_languages: 12,
    certificate_allowed: true,
    certificate_tier: 'downloadable',
    fair_use_per_minute: null,
    limits: [
      { feature: 'ai_request', limit: 20, period: 'month' },
      { feature: 'audio_seconds', limit: null, period: 'day' },
      { feature: 'vocab_words', limit: null, period: 'total' },
      { feature: 'language_slots', limit: 12, period: 'total' },
    ],
  },
  fluent: {
    id: 'fluent',
    name_en: 'Fluent',
    name_ar: 'Fluent',
    price_monthly_usd: 9.99,
    price_yearly_usd: 6.99,
    price_once_usd: null,
    is_lifetime: false,
    max_level: 'C1',
    max_languages: 12,
    certificate_allowed: true,
    certificate_tier: 'verifiable',
    fair_use_per_minute: 30,
    limits: [
      { feature: 'ai_request', limit: null, period: 'month' },
      { feature: 'audio_seconds', limit: null, period: 'day' },
      { feature: 'vocab_words', limit: null, period: 'total' },
      { feature: 'language_slots', limit: 12, period: 'total' },
    ],
  },
  guardian: {
    id: 'guardian',
    name_en: 'Guardian',
    name_ar: 'Guardian',
    price_monthly_usd: null,
    price_yearly_usd: null,
    price_once_usd: 99,
    is_lifetime: true,
    max_level: 'C1',
    max_languages: 12,
    certificate_allowed: true,
    certificate_tier: 'verifiable',
    fair_use_per_minute: 30,
    limits: [
      { feature: 'ai_request', limit: null, period: 'month' },
      { feature: 'audio_seconds', limit: null, period: 'day' },
      { feature: 'vocab_words', limit: null, period: 'total' },
      { feature: 'language_slots', limit: 12, period: 'total' },
    ],
  },
};

/** Monthly AI allowance, kept for the shape /api/ai/status has always returned. */
export const MONTHLY_AI_QUOTAS: Record<PlanTier, number> = {
  spark: 0,
  flow: 20,
  fluent: 999999,
  guardian: 999999,
};

export function isPlanTier(value: unknown): value is PlanTier {
  return typeof value === 'string' && value in PLAN_RANK;
}

export function asPlanTier(value: unknown): PlanTier {
  const raw = String(value ?? '').toLowerCase();
  return isPlanTier(raw) ? raw : 'spark';
}

export function planName(plan: PlanTier, language: Language = 'ar'): string {
  return language === 'ar' ? PLAN_CATALOGUE[plan].name_ar : PLAN_CATALOGUE[plan].name_en;
}

/** Arabic when the caller reads Arabic, English otherwise. */
export function requestLanguage(acceptLanguage: string | undefined): Language {
  const header = String(acceptLanguage || '').toLowerCase();
  if (!header) return 'ar';
  // "ar-EG,ar;q=0.9,en;q=0.8" — the first language wins if it is Arabic, and
  // Arabic anywhere before English still wins.
  const first = header.split(',')[0]?.trim() || '';
  if (first.startsWith('ar')) return 'ar';
  if (first.startsWith('en')) return 'en';
  return header.includes('ar') && !header.startsWith('en') ? 'ar' : 'en';
}

export interface QuotaDecision {
  allowed: boolean;
  reason?: 'limit_reached' | 'not_in_plan' | 'unauthenticated';
  plan: PlanTier;
  feature: string;
  period?: QuotaPeriod | string;
  used: number;
  limit: number | null;
  remaining: number | null;
  resets_at?: string | null;
}

export interface RefusalCopy {
  message: string;
  upgrade: string;
  upgradeUrl: string;
}

function resetWording(period: string | undefined, language: Language): string {
  const day = language === 'ar' ? 'بكرة' : 'tomorrow';
  const month = language === 'ar' ? 'أول الشهر الجاي' : 'at the start of next month';
  if (period === 'day') return day;
  if (period === 'month') return month;
  return language === 'ar' ? 'بعد ما تجدد باقتك' : 'when your plan renews';
}

/**
 * The words a learner reads when a limit stops him. Arabic first, because the
 * product is Arabic-first, and never a bare error code.
 */
export function refusalCopy(decision: QuotaDecision, language: Language = 'ar'): RefusalCopy {
  const plan = asPlanTier(decision.plan);
  const name = planName(plan, language);
  const limit = decision.limit;
  const upgradeUrl = '/pricing';

  if (decision.reason === 'not_in_plan' || (decision.feature === 'ai_request' && limit === 0)) {
    return language === 'ar'
      ? {
          message:
            'المعلم الذكي والتصحيح بالذكاء الاصطناعي مش جزء من الباقة المجانية. رقّي لباقة Flow (٢٠ طلب في الشهر) أو Fluent (بلا حدود) وكمّل من غير ما تقف.',
          upgrade: 'شوف الباقات',
          upgradeUrl,
        }
      : {
          message:
            'The AI tutor and AI feedback are not part of the free plan. Upgrade to Flow (20 requests a month) or Fluent (unlimited) to keep going.',
          upgrade: 'See plans',
          upgradeUrl,
        };
  }

  if (decision.feature === 'ai_request') {
    return language === 'ar'
      ? {
          message: `خلصت ${limit} طلب ذكاء اصطناعي بتاعت الشهر ده في باقة ${name}. طلباتك هتترجع ${resetWording(decision.period, language)}، أو ترقّي لـ Fluent وتخليها بلا حدود.`,
          upgrade: 'ترقية الباقة',
          upgradeUrl,
        }
      : {
          message: `You have used all ${limit} AI requests included in ${name} this month. They renew ${resetWording(decision.period, language)}, or upgrade to Fluent for unlimited AI.`,
          upgrade: 'Upgrade',
          upgradeUrl,
        };
  }

  if (decision.feature === 'audio_seconds') {
    const minutes = Math.max(1, Math.round((limit || 0) / 60));
    return language === 'ar'
      ? {
          message: `خلصت ${minutes} دقائق الاستماع بتاعت النهارده. الصوت هيرجع ${resetWording(decision.period, language)}، أو ترقّي باقتك وتسمع بلا حدود.`,
          upgrade: 'ترقية الباقة',
          upgradeUrl,
        }
      : {
          message: `You have used today's ${minutes} minutes of audio. It resets ${resetWording(decision.period, language)}, or upgrade for unlimited listening.`,
          upgrade: 'Upgrade',
          upgradeUrl,
        };
  }

  if (decision.feature === 'vocab_words') {
    return language === 'ar'
      ? {
          message: `باقتك بتحفظ ${limit} كلمة بس، ووصلت للحد. رقّي باقتك وحفظ كلمات بلا حدود.`,
          upgrade: 'ترقية الباقة',
          upgradeUrl,
        }
      : {
          message: `Your plan keeps ${limit} saved words and you have reached it. Upgrade to save as many as you like.`,
          upgrade: 'Upgrade',
          upgradeUrl,
        };
  }

  if (decision.feature === 'language_slots') {
    return language === 'ar'
      ? {
          message: `باقتك بتفتح ${limit} لغات بس. رقّي باقتك وافتح كل الـ 12 لغة.`,
          upgrade: 'ترقية الباقة',
          upgradeUrl,
        }
      : {
          message: `Your plan opens ${limit} languages. Upgrade to open all 12.`,
          upgrade: 'Upgrade',
          upgradeUrl,
        };
  }

  return language === 'ar'
    ? { message: 'وصلت للحد المسموح في باقتك.', upgrade: 'شوف الباقات', upgradeUrl }
    : { message: 'You have reached your plan limit.', upgrade: 'See plans', upgradeUrl };
}

/** A plan gate refusal: this feature needs a higher plan, no counter involved. */
export function planRequiredCopy(required: PlanTier, current: PlanTier, language: Language = 'ar'): RefusalCopy {
  const needed = planName(required, language);
  const has = planName(current, language);
  return language === 'ar'
    ? {
        message: `الميزة دي متاحة من باقة ${needed} وانت على ${has}. رقّي باقتك وجربها.`,
        upgrade: 'شوف الباقات',
        upgradeUrl: '/pricing',
      }
    : {
        message: `This feature needs the ${needed} plan; you are on ${has}. Upgrade to use it.`,
        upgrade: 'See plans',
        upgradeUrl: '/pricing',
      };
}

/**
 * Speech length in seconds. The engine reads at roughly 150 words a minute
 * and the app speaks every language, so a character-based estimate is more
 * stable than counting words in scripts without spaces.
 */
export function estimateAudioSeconds(text: string): number {
  const characters = String(text || '').trim().length;
  if (!characters) return 0;
  // ~14 characters a second is the pace of the neural voices at rate 1.
  return Math.max(1, Math.ceil(characters / 14));
}
