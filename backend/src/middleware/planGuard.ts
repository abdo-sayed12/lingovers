import type { NextFunction, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { adminSupabase } from '../lib/supabase.js';
import { getSupabaseUser } from './supabaseAuth.js';

export type PlanTier = 'spark' | 'flow' | 'fluent' | 'guardian';

const PLAN_RANK: Record<PlanTier, number> = {
  spark: 0,
  flow: 1,
  fluent: 2,
  guardian: 3,
};

export const MONTHLY_AI_QUOTAS: Record<PlanTier, number> = {
  spark: 0,
  flow: 20,
  fluent: 999999,
  guardian: 999999,
};

function getUserScopedSupabase(req: Request) {
  if (adminSupabase) return adminSupabase;
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  const authHeader = req.headers.authorization || '';
  return createClient(url, anon, {
    global: { headers: authHeader ? { Authorization: authHeader } : {} },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function resolveUserPlan(req: Request, userId: string): Promise<PlanTier> {
  const db = getUserScopedSupabase(req);
  if (!db) return 'spark';
  try {
    const { data } = await db.from('profiles').select('plan').eq('id', userId).maybeSingle();
    const raw = String(data?.plan || 'spark').toLowerCase() as PlanTier;
    return raw in PLAN_RANK ? raw : 'spark';
  } catch {
    return 'spark';
  }
}

export async function getMonthlyAIUsage(req: Request, userId: string): Promise<number> {
  const db = getUserScopedSupabase(req);
  if (!db) return 0;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  try {
    const { count } = await db
      .from('activity_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('action', ['ai_tutor_chat', 'ai_writing_analyze', 'ai_speaking_analyze', 'ai_roleplay'])
      .gte('created_at', monthStart);
    return count || 0;
  } catch {
    return 0;
  }
}

/**
 * Server-side Plan Guard middleware:
 * Never trusts client-supplied `req.body.plan`. Resolves plan from Supabase `profiles`.
 */
export function requirePlan(minPlan: PlanTier) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = getSupabaseUser(res);
    const plan = await resolveUserPlan(req, user.id);
    res.locals.userPlan = plan;

    if (PLAN_RANK[plan] < PLAN_RANK[minPlan]) {
      res.status(403).json({
        code: 'PLAN_REQUIRED',
        requiredPlan: minPlan,
        currentPlan: plan,
        upgradeUrl: '/pricing',
        error: `This feature requires the ${minPlan.toUpperCase()} plan or higher. Upgrade at /pricing.`,
      });
      return;
    }
    next();
  };
}

/**
 * Server-side DB-backed AI Quota Guard:
 * Enforces Spark: 0, Flow: 20/month, Fluent/Guardian: unlimited.
 * Returns HTTP 429 when monthly quota is exceeded.
 */
export async function enforceAIQuota(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = getSupabaseUser(res);
  const plan: PlanTier = res.locals.userPlan || (await resolveUserPlan(req, user.id));
  res.locals.userPlan = plan;

  const limit = MONTHLY_AI_QUOTAS[plan];
  const used = await getMonthlyAIUsage(req, user.id);
  res.locals.aiUsage = { used, limit, plan };

  // In non-production dev/demo testing, allow Spark users up to 5 preview messages if explicitly enabled,
  // otherwise enforce strict Spark: 0 / Flow: 20 / Fluent & Guardian: unlimited.
  const effectiveLimit =
    plan === 'spark' && process.env.ALLOW_SPARK_AI_PREVIEW === 'true' ? 5 : limit;

  if (used >= effectiveLimit) {
    res.status(429).json({
      code: 'QUOTA_EXCEEDED',
      plan,
      used,
      limit: effectiveLimit,
      upgradeUrl: '/pricing',
      error:
        effectiveLimit === 0
          ? 'AI features are available on Flow (20/month) and Fluent (unlimited). Upgrade at /pricing.'
          : `You have reached your monthly AI limit (${effectiveLimit} requests on ${plan}). Upgrade to Fluent for unlimited AI.`,
    });
    return;
  }

  next();
}
