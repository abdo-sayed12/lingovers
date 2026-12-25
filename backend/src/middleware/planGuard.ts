import type { NextFunction, Request, Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { adminSupabase } from '../lib/supabase.js';
import { getSupabaseUser } from './supabaseAuth.js';
import {
  MONTHLY_AI_QUOTAS,
  PLAN_CATALOGUE,
  PLAN_RANK,
  asPlanTier,
  planRequiredCopy,
  refusalCopy,
  requestLanguage,
  type MeteredFeature,
  type PlanTier,
  type QuotaDecision,
} from '../lib/plans.js';

export type { PlanTier };
export { MONTHLY_AI_QUOTAS };

/**
 * A client that carries the caller's own JWT. Every quota decision is made by
 * the database under that identity (public.consume_quota reads auth.uid()), so
 * the API cannot spend someone else's allowance and the browser cannot bypass
 * the check by calling the endpoint directly.
 */
export function userClient(req: Request): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  const authHeader = req.headers.authorization || '';
  if (!url || !anon || !authHeader.startsWith('Bearer ')) return null;

  return createClient(url, anon, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** What the guard asks of the outside world. Swapped out in the tests. */
export interface QuotaBackend {
  plan(req: Request): Promise<PlanTier>;
  consume(req: Request, feature: MeteredFeature, amount: number): Promise<QuotaDecision>;
  status(req: Request, feature: MeteredFeature): Promise<QuotaDecision | null>;
}

const unauthenticated = (feature: string): QuotaDecision => ({
  allowed: false,
  reason: 'unauthenticated',
  plan: 'spark',
  feature,
  used: 0,
  limit: 0,
  remaining: 0,
});

export const supabaseQuotaBackend: QuotaBackend = {
  async plan(req) {
    const user = res_user(req);
    if (!user) return 'spark';

    const db = userClient(req) ?? adminSupabase;
    if (!db) return 'spark';

    try {
      const { data, error } = await db.rpc('my_plan');
      if (error) throw error;
      return asPlanTier(data);
    } catch {
      // Never fall open: if the plan cannot be read, the free plan applies.
      return 'spark';
    }
  },

  async consume(req, feature, amount) {
    const user = res_user(req);
    if (!user) return unauthenticated(feature);

    const db = userClient(req);
    if (!db) return unauthenticated(feature);

    const { data, error } = await db.rpc('consume_quota', { p_feature: feature, p_amount: amount });
    if (error) {
      throw new Error(`quota check failed: ${error.message}`);
    }
    return normalizeDecision(data, feature);
  },

  async status(req, feature) {
    const user = res_user(req);
    if (!user) return null;

    const db = userClient(req);
    if (!db) return null;

    const { data, error } = await db.rpc('quota_status', { p_feature: feature });
    if (error) return null;
    return normalizeDecision(data, feature);
  },
};

let quotaBackend: QuotaBackend = supabaseQuotaBackend;

/** Tests replace the backend with a deterministic one. */
export function setQuotaBackend(next: QuotaBackend): QuotaBackend {
  const previous = quotaBackend;
  quotaBackend = next;
  return previous;
}

export function getQuotaBackend(): QuotaBackend {
  return quotaBackend;
}

/** The authenticated user id, or null. requireSupabaseAuth puts it on the request. */
export function res_user(req: Request): string | null {
  const id = (req as any).supabaseUser?.id;
  return typeof id === 'string' && id ? id : null;
}

function normalizeDecision(raw: unknown, feature: string): QuotaDecision {
  const data = (raw ?? {}) as Record<string, any>;
  return {
    allowed: Boolean(data.allowed),
    reason: data.reason,
    plan: asPlanTier(data.plan),
    feature: String(data.feature || feature),
    period: data.period,
    used: Number(data.used ?? 0),
    limit: data.limit === null || data.limit === undefined ? null : Number(data.limit),
    remaining: data.remaining === null || data.remaining === undefined ? null : Number(data.remaining),
    resets_at: data.resets_at ?? null,
  };
}

/** The plan a learner really has right now, expiry included. */
export async function resolveUserPlan(req: Request): Promise<PlanTier> {
  return quotaBackend.plan(req);
}

function sendRefusal(
  res: Response,
  req: Request,
  status: number,
  code: string,
  copy: { message: string; upgrade: string; upgradeUrl: string },
  extra: Record<string, unknown> = {},
): void {
  const language = requestLanguage(req.headers['accept-language'] as string | undefined);
  res.status(status).json({
    code,
    error: copy.message,
    message_ar: language === 'ar' ? copy.message : undefined,
    message_en: language === 'en' ? copy.message : undefined,
    upgradeLabel: copy.upgrade,
    upgradeUrl: copy.upgradeUrl,
    ...extra,
  });
}

/**
 * Refuse a feature the plan does not include at all (the AI tutor on Spark,
 * a certificate below Fluent). No counter is involved.
 */
export function requirePlan(minPlan: PlanTier) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const plan = await resolveUserPlan(req);
    res.locals.userPlan = plan;

    if (PLAN_RANK[plan] < PLAN_RANK[minPlan]) {
      const language = requestLanguage(req.headers['accept-language'] as string | undefined);
      sendRefusal(res, req, 403, 'PLAN_REQUIRED', planRequiredCopy(minPlan, plan, language), {
        requiredPlan: minPlan,
        currentPlan: plan,
      });
      return;
    }
    next();
  };
}

/**
 * Charge one unit of a metered feature, or refuse with a real Arabic sentence.
 * The charge happens in the database, atomically, so the eleventh request on a
 * ten-request allowance is refused even if ten arrive together.
 */
export function enforceQuota(feature: MeteredFeature, amountFor?: (req: Request) => number) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const amount = Math.max(1, Math.round(amountFor ? amountFor(req) : 1));

    let decision: QuotaDecision;
    try {
      decision = await quotaBackend.consume(req, feature, amount);
    } catch (error: any) {
      // A database that cannot answer must not hand out free access, but a
      // broken counter should not take the whole endpoint down either: the
      // caller sees a clear refusal instead of a silent success.
      console.error('[plan] quota check failed:', error?.message);
      sendRefusal(res, req, 503, 'QUOTA_UNAVAILABLE', {
        message: 'مش قادرين نتأكد من حدود باقتك دلوقتي. جرب تاني بعد لحظة.',
        upgrade: 'شوف الباقات',
        upgradeUrl: '/pricing',
      });
      return;
    }

    res.locals.quota = decision;
    res.locals.userPlan = decision.plan;

    if (!decision.allowed) {
      const language = requestLanguage(req.headers['accept-language'] as string | undefined);
      const copy = refusalCopy(decision, language);
      const status = decision.reason === 'unauthenticated' ? 401 : decision.reason === 'not_in_plan' ? 403 : 429;
      const code = decision.reason === 'unauthenticated' ? 'SIGN_IN_REQUIRED' : decision.reason === 'not_in_plan' ? 'PLAN_REQUIRED' : 'QUOTA_EXCEEDED';

      sendRefusal(res, req, status, code, copy, {
        plan: decision.plan,
        feature: decision.feature,
        used: decision.used,
        limit: decision.limit,
        remaining: 0,
        resetsAt: decision.resets_at ?? null,
      });
      return;
    }

    next();
  };
}

/**
 * The certificate ladder (migration 026): Spark has an in-app completion card
 * and no certificate, Flow earns a downloadable one, Fluent and up earn the
 * publicly verifiable one. The database stamps the tier on the row; this gate
 * refuses the request earlier so the learner gets a sentence, not a 500.
 */
export function requireCertificateEntitlement() {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const plan = await resolveUserPlan(req);
    res.locals.userPlan = plan;
    const tier = PLAN_CATALOGUE[plan].certificate_tier;

    if (tier === 'none') {
      const language = requestLanguage(req.headers['accept-language'] as string | undefined);
      sendRefusal(res, req, 403, 'PLAN_REQUIRED', {
        message:
          language === 'ar'
            ? 'شهادة الإتمام بتبدأ من باقة Flow. باقتك الحالية فيها بطاقة إنجاز داخل التطبيق، وبتلاقيها في صفحة الشهادة.'
            : 'Certificates start at Flow. Your plan includes an in-app completion card, shown on the certificate page.',
        upgrade: language === 'ar' ? 'شوف الباقات' : 'See plans',
        upgradeUrl: '/pricing',
      }, { requiredPlan: 'flow', currentPlan: plan, certificateTier: tier });
      return;
    }

    res.locals.certificateTier = tier;
    next();
  };
}

/** The AI endpoints' shared guard. */
export const enforceAIQuota = enforceQuota('ai_request');

/**
 * Charge if the learner still has allowance, and simply say no if he does not.
 * Used where the free path is still useful — the study plan falls back to the
 * built-in CEFR planner instead of showing an error to a Spark learner.
 */
export async function tryConsumeQuota(req: Request, feature: MeteredFeature, amount = 1): Promise<boolean> {
  try {
    const decision = await quotaBackend.consume(req, feature, Math.max(1, amount));
    return decision.allowed;
  } catch (error: any) {
    console.error('[plan] quota check failed:', error?.message);
    return false;
  }
}

/** What is left, for the app to show a counter without spending anything. */
export async function quotaSnapshot(req: Request, features: MeteredFeature[]): Promise<Record<string, QuotaDecision | null>> {
  const out: Record<string, QuotaDecision | null> = {};
  for (const feature of features) {
    out[feature] = await quotaBackend.status(req, feature);
  }
  return out;
}

export { getSupabaseUser };
