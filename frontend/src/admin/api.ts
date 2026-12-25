import { supabase } from '@/lib/supabase';
import type {
  AdminIdentity,
  AdminRow,
  AuditResponse,
  Overview,
  PaymentsResponse,
  PlanTier,
  UserDetail,
  UserListResponse,
} from './types';

/**
 * Every panel action goes through a database function that checks the
 * caller's permission before it touches anything (migrations 024–026). The
 * browser never writes these tables directly, so the same checks hold when
 * someone calls the API by hand.
 */

export class AdminError extends Error {
  code: string;
  constructor(message: string, code = '') {
    super(message);
    this.code = code;
  }
}

const FRIENDLY: Record<string, string> = {
  ADMIN_AUTH_REQUIRED: 'لازم تسجل دخول تاني عشان تكمل.',
  ADMIN_FORBIDDEN: 'مالكش صلاحية للخطوة دي.',
  ADMIN_ROOT_ONLY: 'الخطوة دي لمالك الموقع بس.',
  ADMIN_ROOT_PROTECTED: 'حساب المالك محمي، مينفعش يتعطل أو يتلغى من هنا.',
  ADMIN_UNKNOWN: 'المستخدم ده مش أدمن.',
  USER_UNKNOWN: 'المستخدم مش موجود.',
  PLAN_UNKNOWN: 'الباقة غير معروفة.',
  PLAN_NOT_PAID: 'المستخدم على الباقة المجانية، فعّل له باقة الأول.',
  PERMISSION_UNKNOWN: 'في صلاحية غير معروفة في الاختيار.',
  REFERENCE_REQUIRED: 'اكتب رقم العملية أو رقم الموبايل.',
};

function toAdminError(error: { message?: string; details?: string | null; hint?: string | null } | null): AdminError {
  if (!error) return new AdminError('حصل خطأ غير متوقع.');
  const code = String(error.message || '');
  // PostgREST puts the raised code in `message`, the Arabic sentence in
  // `details` and the English one in `hint`.
  const message = (error.details && String(error.details)) || FRIENDLY[code] || code || 'حصل خطأ غير متوقع.';
  return new AdminError(message, code);
}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw toAdminError(error);
  return data as T;
}

export const adminApi = {
  me: () => rpc<AdminIdentity>('admin_me'),
  claimRoot: () => rpc<{ ok: boolean; reason?: string; role?: string }>('claim_root'),
  overview: () => rpc<Overview>('admin_overview'),

  users: (params: { query?: string; plan?: string | null; limit?: number; offset?: number }) =>
    rpc<UserListResponse>('admin_users_search', {
      p_query: params.query?.trim() || null,
      p_plan: params.plan || null,
      p_limit: params.limit ?? 25,
      p_offset: params.offset ?? 0,
    }),

  userDetail: (userId: string) => rpc<UserDetail>('admin_user_detail', { p_user: userId }),

  updateUser: (params: {
    userId: string;
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    note?: string;
  }) =>
    rpc<{ ok: boolean }>('admin_update_user', {
      p_user: params.userId,
      p_name: params.name ?? null,
      p_phone: params.phone ?? null,
      p_address: params.address ?? null,
      p_city: params.city ?? null,
      p_country: params.country ?? null,
      p_note: params.note ?? null,
    }),

  activatePlan: (params: {
    userId: string;
    plan: PlanTier;
    days: number;
    amount: number;
    currency: string;
    method: string;
    reference?: string;
    note?: string;
  }) =>
    rpc<{ ok: boolean; plan: PlanTier; plan_expires_at: string | null }>('admin_activate_plan', {
      p_user: params.userId,
      p_plan: params.plan,
      p_days: params.days,
      p_amount: params.amount,
      p_currency: params.currency,
      p_method: params.method,
      p_reference: params.reference ?? null,
      p_note: params.note ?? null,
    }),

  extendPlan: (params: {
    userId: string;
    days: number;
    amount: number;
    currency: string;
    method: string;
    reference?: string;
    note?: string;
  }) =>
    rpc<{ ok: boolean; plan: PlanTier; plan_expires_at: string | null }>('admin_extend_plan', {
      p_user: params.userId,
      p_days: params.days,
      p_amount: params.amount,
      p_currency: params.currency,
      p_method: params.method,
      p_reference: params.reference ?? null,
      p_note: params.note ?? null,
    }),

  cancelPlan: (userId: string, note?: string) =>
    rpc<{ ok: boolean; plan: PlanTier }>('admin_cancel_plan', { p_user: userId, p_note: note ?? null }),

  recordPayment: (params: {
    userId: string;
    plan: PlanTier;
    amount: number;
    currency: string;
    method: string;
    reference?: string;
    note?: string;
    activate: boolean;
    days: number;
  }) =>
    rpc<{ ok: boolean; payment_id: string; plan?: PlanTier; plan_expires_at?: string | null }>('admin_record_payment', {
      p_user: params.userId,
      p_plan: params.plan,
      p_amount: params.amount,
      p_currency: params.currency,
      p_method: params.method,
      p_reference: params.reference ?? null,
      p_note: params.note ?? null,
      p_activate: params.activate,
      p_days: params.days,
    }),

  payments: (params: { query?: string; status?: string | null; limit?: number; offset?: number }) =>
    rpc<PaymentsResponse>('admin_payments_list', {
      p_query: params.query?.trim() || null,
      p_status: params.status || null,
      p_limit: params.limit ?? 25,
      p_offset: params.offset ?? 0,
    }),

  admins: () => rpc<AdminRow[]>('admin_list_admins'),
  createAdmin: (email: string, permissions: string[]) =>
    rpc<{ ok: boolean; user_id: string }>('admin_create_admin', { p_email: email, p_permissions: permissions }),
  updateAdmin: (userId: string, permissions: string[], isActive: boolean) =>
    rpc<{ ok: boolean }>('admin_update_admin', { p_user: userId, p_permissions: permissions, p_is_active: isActive }),
  revokeAdmin: (userId: string, note?: string) =>
    rpc<{ ok: boolean }>('admin_revoke_admin', { p_user: userId, p_note: note ?? null }),

  audit: (params: { actor?: string; action?: string; limit?: number; offset?: number }) =>
    rpc<AuditResponse>('admin_audit_list', {
      p_actor: params.actor?.trim() || null,
      p_action: params.action?.trim() || null,
      p_limit: params.limit ?? 50,
      p_offset: params.offset ?? 0,
    }),
};

/* ---------------------------------------------------------------- *
 * Formatting helpers shared by the panel pages
 * ---------------------------------------------------------------- */

export const PLAN_LABEL: Record<PlanTier, string> = {
  spark: 'Spark · مجانية',
  flow: 'Flow',
  fluent: 'Fluent',
  guardian: 'Guardian',
};

export const PLAN_TONE: Record<PlanTier, string> = {
  spark: 'bg-white/[0.06] text-slate-300 border-white/10',
  flow: 'bg-sky-500/15 text-sky-200 border-sky-400/30',
  fluent: 'bg-violet-500/15 text-violet-200 border-violet-400/30',
  guardian: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30',
};

export const METHOD_LABEL: Record<string, string> = {
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستاباي',
  fawry: 'فوري',
  bank_transfer: 'تحويل بنكي',
  card: 'بطاقة',
  stripe: 'Stripe',
  paddle: 'Paddle',
  lemonsqueezy: 'Lemon Squeezy',
  other: 'أخرى',
};

export const STATUS_LABEL: Record<string, string> = {
  pending: 'في انتظار المراجعة',
  confirmed: 'مؤكد',
  failed: 'فشل',
  refunded: 'مسترد',
  active: 'نشط',
  canceled: 'ملغي',
  expired: 'منتهي',
  past_due: 'متأخر',
  trialing: 'تجربة',
};

const dateFormatter = new Intl.DateTimeFormat('ar-EG', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('ar-EG', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

export function formatMoney(amount: number | null | undefined, currency?: string | null): string {
  const value = Number(amount || 0);
  const formatted = value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const symbol = currency === 'EGP' ? 'ج.م' : currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency || '';
  return `${formatted} ${symbol}`.trim();
}

export function daysLeft(value?: string | null): number | null {
  if (!value) return null;
  const end = new Date(value).getTime();
  if (Number.isNaN(end)) return null;
  return Math.ceil((end - Date.now()) / 86_400_000);
}
