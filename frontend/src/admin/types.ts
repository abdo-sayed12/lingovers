/** Shapes returned by the panel's database functions (migrations 023–025). */

export type PlanTier = 'spark' | 'flow' | 'fluent' | 'guardian';
export type CEFRLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface PermissionCatalogueEntry {
  key: string;
  ar: string;
  en: string;
}

export interface AdminIdentity {
  is_admin: boolean;
  reason?: 'signed_out' | 'not_admin';
  user_id?: string;
  email?: string;
  name?: string;
  role?: 'root' | 'admin';
  is_root?: boolean;
  permissions?: string[];
  catalogue?: PermissionCatalogueEntry[];
}

export interface PlanRow {
  id: PlanTier;
  name_en: string;
  name_ar: string;
  summary_ar?: string;
  summary_en?: string;
  price_monthly_usd: number | null;
  price_yearly_usd: number | null;
  price_once_usd: number | null;
  is_lifetime: boolean;
  max_level: CEFRLevel;
  max_languages: number;
  certificate_allowed: boolean;
  fair_use_per_minute: number | null;
  sort_order: number;
  is_active: boolean;
}

export interface RevenueLine {
  currency: string;
  amount: number;
}

export interface ExpiringRow {
  user_id: string;
  email: string | null;
  name: string | null;
  plan: PlanTier;
  expires_at: string;
}

export interface Overview {
  users_total: number;
  users_new_7d: number;
  active_7d: number;
  paying_total: number;
  by_plan: Record<string, number>;
  revenue_month: RevenueLine[];
  revenue_total: RevenueLine[];
  pending_payments: number;
  expiring_7d: ExpiringRow[];
  ai_requests_today: number;
  audio_minutes_today: number;
  plans: PlanRow[];
  generated_at: string;
}

export interface UserListRow {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  active_language: string | null;
  plan: PlanTier;
  effective_plan: PlanTier;
  plan_expires_at: string | null;
  created_at: string;
  last_active: string | null;
  streak_days: number;
  languages: number;
  xp_total: number;
  payments_count: number;
  last_payment_at: string | null;
}

export interface UserListResponse {
  total: number;
  limit: number;
  offset: number;
  rows: UserListRow[];
}

export interface PaymentRow {
  id: string;
  user_id: string;
  email: string | null;
  name: string | null;
  plan_id: PlanTier | null;
  amount: number;
  currency: string;
  method: string;
  reference: string | null;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  note: string | null;
  period_days: number | null;
  paid_at: string | null;
  created_at: string;
  recorded_by_email?: string | null;
}

export interface PaymentsResponse {
  total: number;
  limit: number;
  offset: number;
  rows: PaymentRow[];
}

export interface UserDetail {
  found: boolean;
  profile?: {
    id: string;
    email: string | null;
    name: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    country: string | null;
    native_language: string | null;
    active_language: string | null;
    current_level: CEFRLevel | null;
    plan: PlanTier;
    plan_expires_at: string | null;
    streak_days: number;
    last_active: string | null;
    onboarding_completed: boolean;
    learning_goal: string | null;
    daily_goal_xp: number;
    created_at: string;
    updated_at: string;
  };
  signup_meta?: Record<string, unknown>;
  effective_plan?: PlanTier;
  plan_row?: PlanRow | null;
  languages?: { code: string; level: CEFRLevel; progress: number; lessons_completed: number; last_active_at: string | null }[];
  subscription?: {
    id: string;
    plan: PlanTier;
    status: string;
    source: string;
    current_period_start: string | null;
    current_period_end: string | null;
    amount: number | null;
    currency: string | null;
    method: string | null;
    reference: string | null;
    note: string | null;
    created_at: string;
  } | null;
  payments?: PaymentRow[];
  certificates?: { certificate_id: string; language_code: string; level: CEFRLevel; issued_at: string; status: string }[];
  activity?: {
    xp_total: number;
    xp_30d: number;
    events: number;
    last_activity: string | null;
    ai_used_month: number;
    audio_seconds_today: number;
    vocab_words: number;
  };
  audit?: AuditRow[];
}

export interface AdminRow {
  user_id: string;
  email: string | null;
  name: string | null;
  role: 'root' | 'admin';
  permissions: string[];
  is_active: boolean;
  created_at: string;
  revoked_at: string | null;
  created_by_email: string | null;
}

export interface AuditRow {
  id: number;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface AuditResponse {
  total: number;
  limit: number;
  offset: number;
  rows: AuditRow[];
}
