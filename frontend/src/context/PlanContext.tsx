import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { PLAN_AI_LIMITS, type PlanId } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';

const PLAN_RANK: Record<PlanId, number> = {
  spark: 0,
  flow: 1,
  fluent: 2,
  guardian: 3,
};

interface PlanContextValue {
  plan: PlanId;
  monthlyAILimit: number;
  isUnlimitedAI: boolean;
  canAccess: (minPlan: PlanId) => boolean;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();

  const value = useMemo<PlanContextValue>(() => {
    const raw = (profile?.plan || 'spark').toLowerCase() as PlanId;
    const plan: PlanId = raw in PLAN_RANK ? raw : 'spark';
    const monthlyAILimit = PLAN_AI_LIMITS[plan].monthly;
    return {
      plan,
      monthlyAILimit,
      isUnlimitedAI: monthlyAILimit >= 9999,
      canAccess: (minPlan: PlanId) => PLAN_RANK[plan] >= PLAN_RANK[minPlan],
    };
  }, [profile?.plan]);

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error('usePlan must be used inside PlanProvider');
  return ctx;
}
