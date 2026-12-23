export const BRAND_NAME = 'LingoVerse';
export const BRAND_TAGLINE_EN = 'Learn 12 Languages. One World.';
export const BRAND_TAGLINE_AR = 'تعلّم 12 لغة. عالم واحد.';
export const LANGUAGES_COUNT = 12;
export const CEFR_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const;
export const PLACEMENT_QUESTIONS_COUNT = 18;
export const SUPPORT_EMAIL = 'support@lingoverse.app';
export const SITE_URL = 'https://lingovers-3cxunsu18-codex-team2.vercel.app';

export type PlanId = 'spark' | 'flow' | 'fluent' | 'guardian';

export const PLAN_AI_LIMITS: Record<PlanId, { monthly: number; labelEn: string; labelAr: string }> = {
  spark: { monthly: 0, labelEn: '0 AI calls / month (Free tier)', labelAr: '0 طلبات ذكاء اصطناعي شهرياً' },
  flow: { monthly: 20, labelEn: '20 AI calls / month', labelAr: '20 طلب ذكاء اصطناعي شهرياً' },
  fluent: { monthly: 999999, labelEn: 'Unlimited AI (Fair Use)', labelAr: 'ذكاء اصطناعي غير محدود' },
  guardian: { monthly: 999999, labelEn: 'Unlimited AI Lifetime', labelAr: 'ذكاء اصطناعي غير محدود مدى الحياة' },
};
