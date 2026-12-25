import { Router, type Request, type Response } from 'express';
import { adminSupabase } from '../lib/supabase.js';
import { requireSupabaseAuth } from '../middleware/supabaseAuth.js';
import { quotaSnapshot, resolveUserPlan } from '../middleware/planGuard.js';
import { PLAN_CATALOGUE, PLAN_RANK, type PlanTier } from '../lib/plans.js';

const router = Router();

const PLAN_ORDER: PlanTier[] = ['spark', 'flow', 'fluent', 'guardian'];

/**
 * GET /api/plans
 * The catalogue as the database holds it, with the built-in copy as a
 * fallback so the page still renders when the database is unreachable.
 */
router.get('/', async (_req: Request, res: Response) => {
  const fallback = PLAN_ORDER.map((id) => ({ ...PLAN_CATALOGUE[id] }));

  if (!adminSupabase) {
    res.json({ plans: fallback, source: 'built-in' });
    return;
  }

  try {
    const [{ data: plans }, { data: limits }] = await Promise.all([
      adminSupabase.from('plans').select('*').eq('is_active', true).order('sort_order'),
      adminSupabase.from('plan_limits').select('*'),
    ]);

    if (!plans?.length) {
      res.json({ plans: fallback, source: 'built-in' });
      return;
    }

    res.json({
      source: 'database',
      plans: plans.map((plan: any) => ({
        id: plan.id,
        name_en: plan.name_en,
        name_ar: plan.name_ar,
        summary_ar: plan.summary_ar,
        summary_en: plan.summary_en,
        price_monthly_usd: plan.price_monthly_usd,
        price_yearly_usd: plan.price_yearly_usd,
        price_once_usd: plan.price_once_usd,
        is_lifetime: plan.is_lifetime,
        max_level: plan.max_level,
        max_languages: plan.max_languages,
        certificate_allowed: plan.certificate_allowed,
        certificate_tier: plan.certificate_tier,
        fair_use_per_minute: plan.fair_use_per_minute,
        limits: (limits || [])
          .filter((limit: any) => limit.plan_id === plan.id)
          .map((limit: any) => ({
            feature: limit.feature,
            limit: limit.limit_value,
            period: limit.period,
          })),
      })),
    });
  } catch {
    res.json({ plans: fallback, source: 'built-in' });
  }
});

/**
 * GET /api/plans/mine
 * The plan in force right now and what is left on every metered feature.
 * Reading this spends nothing.
 */
router.get('/mine', requireSupabaseAuth, async (req: Request, res: Response) => {
  const plan = await resolveUserPlan(req);
  const quotas = await quotaSnapshot(req, ['ai_request', 'audio_seconds', 'vocab_words', 'language_slots']);
  const definition = PLAN_CATALOGUE[plan];

  res.json({
    plan,
    rank: PLAN_RANK[plan],
    name_ar: definition.name_ar,
    name_en: definition.name_en,
    max_level: definition.max_level,
    max_languages: definition.max_languages,
    certificate_allowed: definition.certificate_allowed,
    certificate_tier: definition.certificate_tier,
    fair_use_per_minute: definition.fair_use_per_minute,
    quotas,
  });
});

export default router;
