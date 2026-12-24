-- ============================================================
--  LingoVers · 024 · The owner's panel
--
--  Vodafone Cash, InstaPay and Fawry do not confirm themselves, so a plan
--  is switched on by hand. This migration gives that hand a place to work:
--
--    admin_users        the root owner (exactly one) and the admins he adds,
--                       each with a set of permissions
--    payments           the money trail: amount, currency, method, reference
--    admin_audit_log    every admin action, append-only
--    platform_settings  the root owner's email and other switches
--
--  Every function below is SECURITY DEFINER and starts by checking the
--  caller's permission, so the browser cannot reach the tables directly and
--  a non-root admin cannot perform a root-only action even if he crafts the
--  request by hand. Each mutation writes its own audit row, so a change
--  cannot be made without a record of who made it.
--
--  Safe to run on production data: it only creates objects and adds nullable
--  columns. Run it once in Supabase → SQL Editor.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. Settings
-- ------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value) values
  -- The one account that can claim the root owner role. Confirmed by the
  -- owner's side: oldest profile on the project, the only account with real
  -- progress, last signed in Dec 23. Note the spelling "apdo", not "abdo".
  -- Change this row if that ever stops being his login.
  ('root_email', 'apdo.sayed48@gmail.com'),
  ('site_name', 'LingoVers')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- 2. Admins
-- ------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null default 'admin' check (role in ('root', 'admin')),
  permissions text[] not null default '{}'::text[],
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- One root owner, enforced by the database rather than by convention.
create unique index if not exists idx_admin_users_single_root
  on public.admin_users ((role))
  where role = 'root' and is_active and revoked_at is null;

create index if not exists idx_admin_users_active on public.admin_users (is_active);

drop trigger if exists admin_users_set_updated_at on public.admin_users;
create trigger admin_users_set_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

create table if not exists public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid,
  actor_email text,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_recent on public.admin_audit_log (created_at desc);
create index if not exists idx_admin_audit_actor on public.admin_audit_log (actor_id, created_at desc);
create index if not exists idx_admin_audit_target on public.admin_audit_log (target_type, target_id, created_at desc);

-- ------------------------------------------------------------
-- 3. Payments, and what a subscription now has to record
-- ------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text references public.plans(id),
  amount numeric(12,2) not null default 0,
  currency text not null default 'EGP',
  method text not null default 'other'
    check (method in ('vodafone_cash', 'instapay', 'fawry', 'bank_transfer',
                      'card', 'stripe', 'paddle', 'lemonsqueezy', 'other')),
  reference text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'failed', 'refunded')),
  note text,
  period_days integer,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  recorded_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_user on public.payments (user_id, created_at desc);
create index if not exists idx_payments_status on public.payments (status, created_at desc);

alter table public.subscriptions
  add column if not exists source text not null default 'manual'
    check (source in ('manual', 'stripe', 'paddle', 'lemonsqueezy', 'guardian')),
  add column if not exists amount numeric(12,2),
  add column if not exists currency text,
  add column if not exists method text,
  add column if not exists reference text,
  add column if not exists note text,
  add column if not exists activated_by uuid references public.profiles(id) on delete set null,
  add column if not exists payment_id uuid references public.payments(id) on delete set null;

create index if not exists idx_subscriptions_user on public.subscriptions (user_id, created_at desc);

-- ------------------------------------------------------------
-- 4. Who is an admin, and what he may do
-- ------------------------------------------------------------
create or replace function public.admin_permission_catalogue()
returns jsonb
language sql
immutable
as $$
  select jsonb_build_array(
    jsonb_build_object('key', 'overview.read',       'ar', 'عرض النظرة العامة',        'en', 'See the overview'),
    jsonb_build_object('key', 'users.read',          'ar', 'عرض المستخدمين وبياناتهم',  'en', 'See users and their details'),
    jsonb_build_object('key', 'users.update',        'ar', 'تعديل بيانات التواصل',       'en', 'Edit contact details'),
    jsonb_build_object('key', 'subscriptions.manage','ar', 'تفعيل وتعديل الباقات',       'en', 'Activate and change plans'),
    jsonb_build_object('key', 'payments.manage',     'ar', 'تسجيل المدفوعات',            'en', 'Record payments'),
    jsonb_build_object('key', 'audit.read',          'ar', 'قراءة سجل العمليات',         'en', 'Read the audit log'),
    jsonb_build_object('key', 'admins.manage',       'ar', 'إدارة الأدمنز (للمالك فقط)', 'en', 'Manage admins (root only)')
  );
$$;

create or replace function public.admin_is_root()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users a
     where a.user_id = auth.uid()
       and a.role = 'root'
       and a.is_active
       and a.revoked_at is null
  );
$$;

create or replace function public.admin_can(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users a
     where a.user_id = auth.uid()
       and a.is_active
       and a.revoked_at is null
       and (a.role = 'root' or p_permission = any (a.permissions))
  );
$$;

-- Every admin function calls this first; the message names the permission so
-- the panel can say plainly what is missing.
create or replace function public.admin_require(p_permission text)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'ADMIN_AUTH_REQUIRED'
      using errcode = '42501', detail = 'يجب تسجيل الدخول.', hint = 'Sign in first.';
  end if;

  if not public.admin_can(p_permission) then
    raise exception 'ADMIN_FORBIDDEN'
      using errcode = '42501',
            detail = format('لا تملك صلاحية %s.', p_permission),
            hint = format('Your admin account does not have the %s permission.', p_permission);
  end if;
end;
$$;

create or replace function public.admin_require_root()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'ADMIN_AUTH_REQUIRED'
      using errcode = '42501', detail = 'يجب تسجيل الدخول.', hint = 'Sign in first.';
  end if;

  if not public.admin_is_root() then
    raise exception 'ADMIN_ROOT_ONLY'
      using errcode = '42501',
            detail = 'هذا الإجراء متاح لمالك الموقع فقط.',
            hint = 'Only the root owner can do this.';
  end if;
end;
$$;

create or replace function public.admin_write_audit(
  p_action text,
  p_target_type text,
  p_target_id text,
  p_detail jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_role text;
begin
  select p.email into v_email from public.profiles p where p.id = auth.uid();
  select a.role into v_role from public.admin_users a where a.user_id = auth.uid();

  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, target_type, target_id, detail)
  values (auth.uid(), v_email, coalesce(v_role, 'system'), p_action, p_target_type, p_target_id, coalesce(p_detail, '{}'::jsonb));
end;
$$;

-- ------------------------------------------------------------
-- 5. Claiming the root owner
-- ------------------------------------------------------------
create or replace function public.claim_root()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_root_email text;
begin
  if v_uid is null then
    raise exception 'ADMIN_AUTH_REQUIRED'
      using errcode = '42501', detail = 'يجب تسجيل الدخول.', hint = 'Sign in first.';
  end if;

  if exists (select 1 from public.admin_users
              where role = 'root' and is_active and revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'root_exists');
  end if;

  select value into v_root_email from public.platform_settings where key = 'root_email';
  select email into v_email from public.profiles where id = v_uid;

  if v_root_email is null or v_email is null or lower(v_email) <> lower(v_root_email) then
    return jsonb_build_object('ok', false, 'reason', 'not_root_email');
  end if;

  insert into public.admin_users (user_id, role, permissions, is_active)
  values (v_uid, 'root', '{}'::text[], true);

  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, target_type, target_id, detail)
  values (v_uid, v_email, 'root', 'admin.root_claimed', 'user', v_uid::text, jsonb_build_object('email', v_email));

  return jsonb_build_object('ok', true, 'role', 'root');
end;
$$;

-- If the owner already has an account when this migration runs, he is root
-- from the first second and does not have to claim anything.
do $$
declare
  v_root_email text;
  v_uid uuid;
begin
  select value into v_root_email from public.platform_settings where key = 'root_email';
  if v_root_email is null or length(trim(v_root_email)) = 0 then
    return;
  end if;

  select id into v_uid from public.profiles where lower(email) = lower(v_root_email) limit 1;
  if v_uid is null then
    return;
  end if;

  insert into public.admin_users (user_id, role, permissions, is_active)
  values (v_uid, 'root', '{}'::text[], true)
  on conflict (user_id) do nothing;

  insert into public.admin_audit_log (actor_id, actor_email, actor_role, action, target_type, target_id, detail)
  select v_uid, v_root_email, 'root', 'admin.root_seeded', 'user', v_uid::text, '{}'::jsonb
  where not exists (
    select 1 from public.admin_audit_log where action = 'admin.root_seeded' and target_id = v_uid::text
  );
end $$;

-- ------------------------------------------------------------
-- 6. Reading the panel
-- ------------------------------------------------------------
create or replace function public.admin_me()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_row public.admin_users;
  v_profile public.profiles;
begin
  if auth.uid() is null then
    return jsonb_build_object('is_admin', false, 'reason', 'signed_out');
  end if;

  select * into v_row from public.admin_users where user_id = auth.uid();
  if v_row.user_id is null or not v_row.is_active or v_row.revoked_at is not null then
    return jsonb_build_object('is_admin', false, 'reason', 'not_admin');
  end if;

  select * into v_profile from public.profiles where id = auth.uid();

  return jsonb_build_object(
    'is_admin', true,
    'user_id', v_row.user_id,
    'email', v_profile.email,
    'name', v_profile.name,
    'role', v_row.role,
    'is_root', v_row.role = 'root',
    'permissions', to_jsonb(v_row.permissions),
    'catalogue', public.admin_permission_catalogue()
  );
end;
$$;

create or replace function public.admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  perform public.admin_require('overview.read');
  perform public.expire_plans();

  select jsonb_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_new_7d', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'active_7d', (select count(*) from public.profiles where last_active >= (now() at time zone 'UTC')::date - 7),
    'paying_total', (select count(*) from public.profiles p
                      where public.effective_plan(p.id) in ('flow', 'fluent', 'guardian')),
    'by_plan', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (
                  select public.effective_plan(p.id) as plan, count(*) as n
                    from public.profiles p group by 1) s),
    'revenue_month', (select coalesce(jsonb_agg(jsonb_build_object('currency', currency, 'amount', total)), '[]'::jsonb)
                        from (select currency, sum(amount) as total
                                from public.payments
                               where status = 'confirmed'
                                 and coalesce(paid_at, created_at) >= date_trunc('month', now())
                               group by currency) r),
    'revenue_total', (select coalesce(jsonb_agg(jsonb_build_object('currency', currency, 'amount', total)), '[]'::jsonb)
                        from (select currency, sum(amount) as total
                                from public.payments where status = 'confirmed'
                               group by currency) r),
    'pending_payments', (select count(*) from public.payments where status = 'pending'),
    'expiring_7d', (select coalesce(jsonb_agg(jsonb_build_object(
                        'user_id', p.id, 'email', p.email, 'name', p.name,
                        'plan', p.plan, 'expires_at', p.plan_expires_at) order by p.plan_expires_at), '[]'::jsonb)
                      from public.profiles p
                     where p.plan in ('flow', 'fluent')
                       and p.plan_expires_at is not null
                       and p.plan_expires_at > now()
                       and p.plan_expires_at <= now() + interval '7 days'),
    'ai_requests_today', (select coalesce(sum(used), 0) from public.usage_counters
                           where feature = 'ai_request'
                             and period_start = date_trunc('month', now() at time zone 'UTC')::date),
    'audio_minutes_today', (select round(coalesce(sum(used), 0) / 60.0, 1) from public.usage_counters
                             where feature = 'audio_seconds'
                               and period_start = (now() at time zone 'UTC')::date),
    'plans', (select coalesce(jsonb_agg(to_jsonb(pl) order by pl.sort_order), '[]'::jsonb) from public.plans pl),
    'generated_at', now()
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_users_search(
  p_query text default null,
  p_plan text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_q text := nullif(trim(coalesce(p_query, '')), '');
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total integer;
  v_rows jsonb;
begin
  perform public.admin_require('users.read');

  with filtered as (
    select p.*, public.effective_plan(p.id) as eff
      from public.profiles p
     where (v_q is null
            or p.email ilike '%' || v_q || '%'
            or p.name ilike '%' || v_q || '%'
            or p.phone ilike '%' || v_q || '%'
            or p.city ilike '%' || v_q || '%')
       and (p_plan is null or p_plan = '' or public.effective_plan(p.id) = p_plan)
  )
  select count(*) into v_total from filtered;

  with filtered as (
    select p.*, public.effective_plan(p.id) as eff
      from public.profiles p
     where (v_q is null
            or p.email ilike '%' || v_q || '%'
            or p.name ilike '%' || v_q || '%'
            or p.phone ilike '%' || v_q || '%'
            or p.city ilike '%' || v_q || '%')
       and (p_plan is null or p_plan = '' or public.effective_plan(p.id) = p_plan)
  )
  select coalesce(jsonb_agg(row_json order by created_at desc), '[]'::jsonb) into v_rows
    from (
      select jsonb_build_object(
               'id', f.id,
               'email', f.email,
               'name', f.name,
               'phone', f.phone,
               'city', f.city,
               'country', f.country,
               'active_language', f.active_language,
               'plan', f.plan,
               'effective_plan', f.eff,
               'plan_expires_at', f.plan_expires_at,
               'created_at', f.created_at,
               'last_active', f.last_active,
               'streak_days', f.streak_days,
               'languages', (select count(*) from public.user_languages ul where ul.user_id = f.id),
               'xp_total', (select coalesce(sum(al.xp), 0) from public.activity_log al where al.user_id = f.id),
               'payments_count', (select count(*) from public.payments pay where pay.user_id = f.id and pay.status = 'confirmed'),
               'last_payment_at', (select max(coalesce(pay.paid_at, pay.created_at)) from public.payments pay where pay.user_id = f.id and pay.status = 'confirmed')
             ) as row_json,
             f.created_at
        from filtered f
       order by f.created_at desc
       limit v_limit offset v_offset
    ) rows;

  return jsonb_build_object('total', v_total, 'limit', v_limit, 'offset', v_offset, 'rows', v_rows);
end;
$$;

create or replace function public.admin_user_detail(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_result jsonb;
begin
  perform public.admin_require('users.read');

  select * into v_profile from public.profiles where id = p_user;
  if v_profile.id is null then
    return jsonb_build_object('found', false);
  end if;

  select jsonb_build_object(
    'found', true,
    'profile', to_jsonb(v_profile) - 'study_plan',
    'signup_meta', coalesce(v_profile.signup_meta, '{}'::jsonb),
    'effective_plan', public.effective_plan(p_user),
    'plan_row', (select to_jsonb(pl) from public.plans pl where pl.id = public.effective_plan(p_user)),
    'languages', (select coalesce(jsonb_agg(jsonb_build_object(
                    'code', ul.language_code, 'level', ul.level, 'progress', ul.progress,
                    'lessons_completed', ul.lessons_completed, 'last_active_at', ul.last_active_at)
                    order by ul.last_active_at desc nulls last), '[]'::jsonb)
                  from public.user_languages ul where ul.user_id = p_user),
    'subscription', (select to_jsonb(s) from public.subscriptions s
                      where s.user_id = p_user
                      order by (s.status = 'active') desc, s.created_at desc limit 1),
    'payments', (select coalesce(jsonb_agg(to_jsonb(pay) order by pay.created_at desc), '[]'::jsonb)
                   from (select * from public.payments where user_id = p_user order by created_at desc limit 25) pay),
    'certificates', (select coalesce(jsonb_agg(jsonb_build_object(
                        'certificate_id', c.certificate_id, 'language_code', c.language_code,
                        'level', c.level, 'issued_at', c.issued_at, 'status', c.status)
                        order by c.issued_at desc), '[]'::jsonb)
                      from public.certificates c where c.user_id = p_user),
    'activity', jsonb_build_object(
      'xp_total', (select coalesce(sum(xp), 0) from public.activity_log where user_id = p_user),
      'xp_30d', (select coalesce(sum(xp), 0) from public.activity_log where user_id = p_user and created_at >= now() - interval '30 days'),
      'events', (select count(*) from public.activity_log where user_id = p_user),
      'last_activity', (select max(created_at) from public.activity_log where user_id = p_user),
      'ai_used_month', (select coalesce(used, 0) from public.usage_counters
                         where user_id = p_user and feature = 'ai_request'
                           and period_start = date_trunc('month', now() at time zone 'UTC')::date),
      'audio_seconds_today', (select coalesce(used, 0) from public.usage_counters
                               where user_id = p_user and feature = 'audio_seconds'
                                 and period_start = (now() at time zone 'UTC')::date),
      'vocab_words', (select count(*) from public.vocabulary where user_id = p_user)
    ),
    'audit', (select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc), '[]'::jsonb)
                from (select * from public.admin_audit_log
                       where target_type = 'user' and target_id = p_user::text
                       order by created_at desc limit 20) a)
  ) into v_result;

  return v_result;
end;
$$;

-- ------------------------------------------------------------
-- 7. Changing a plan by hand
-- ------------------------------------------------------------
-- The shared body of "activate" and "extend". Not exposed to the browser;
-- the two public wrappers below check the permission first.
create or replace function public.admin_apply_plan(
  p_user uuid,
  p_plan text,
  p_days integer,
  p_amount numeric,
  p_currency text,
  p_method text,
  p_reference text,
  p_note text,
  p_payment_id uuid,
  p_audit_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan public.plans;
  v_current public.profiles;
  v_base timestamptz;
  v_expires timestamptz;
  v_sub_id uuid;
  v_days integer := greatest(coalesce(p_days, 0), 0);
begin
  select * into v_plan from public.plans where id = p_plan and is_active;
  if v_plan.id is null then
    raise exception 'PLAN_UNKNOWN'
      using errcode = '22023', detail = format('الباقة "%s" غير موجودة.', p_plan),
            hint = format('Unknown plan "%s".', p_plan);
  end if;

  select * into v_current from public.profiles where id = p_user;
  if v_current.id is null then
    raise exception 'USER_UNKNOWN'
      using errcode = '22023', detail = 'المستخدم غير موجود.', hint = 'Unknown user.';
  end if;

  if v_plan.is_lifetime then
    v_expires := null;
  else
    -- Extending the same paid plan continues from its current end; anything
    -- else starts from now.
    if v_current.plan = v_plan.id and v_current.plan_expires_at is not null and v_current.plan_expires_at > now() then
      v_base := v_current.plan_expires_at;
    else
      v_base := now();
    end if;
    v_expires := v_base + make_interval(days => greatest(v_days, 1));
  end if;

  update public.profiles
     set plan = v_plan.id,
         plan_expires_at = v_expires,
         updated_at = now()
   where id = p_user;

  insert into public.subscriptions (
    user_id, plan, status, source, current_period_start, current_period_end,
    amount, currency, method, reference, note, activated_by, payment_id
  ) values (
    p_user, v_plan.id, 'active', case when v_plan.is_lifetime then 'guardian' else 'manual' end,
    now(), v_expires,
    p_amount, p_currency, p_method, p_reference, p_note, auth.uid(), p_payment_id
  )
  returning id into v_sub_id;

  if p_payment_id is not null then
    update public.payments
       set subscription_id = v_sub_id,
           status = 'confirmed',
           paid_at = coalesce(paid_at, now())
     where id = p_payment_id;
  end if;

  perform public.admin_write_audit(
    p_audit_action, 'user', p_user::text,
    jsonb_build_object(
      'plan', v_plan.id,
      'days', case when v_plan.is_lifetime then null else greatest(v_days, 1) end,
      'expires_at', v_expires,
      'amount', p_amount,
      'currency', p_currency,
      'method', p_method,
      'reference', p_reference,
      'note', p_note,
      'subscription_id', v_sub_id,
      'payment_id', p_payment_id,
      'previous_plan', v_current.plan,
      'previous_expires_at', v_current.plan_expires_at
    )
  );

  return jsonb_build_object(
    'ok', true,
    'plan', v_plan.id,
    'plan_expires_at', v_expires,
    'subscription_id', v_sub_id,
    'effective_plan', public.effective_plan(p_user)
  );
end;
$$;

create or replace function public.admin_activate_plan(
  p_user uuid,
  p_plan text,
  p_days integer default 30,
  p_amount numeric default 0,
  p_currency text default 'EGP',
  p_method text default 'other',
  p_reference text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require('subscriptions.manage');
  return public.admin_apply_plan(p_user, p_plan, p_days, p_amount, p_currency, p_method, p_reference, p_note, null, 'subscription.activated');
end;
$$;

create or replace function public.admin_extend_plan(
  p_user uuid,
  p_days integer default 30,
  p_amount numeric default 0,
  p_currency text default 'EGP',
  p_method text default 'other',
  p_reference text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
begin
  perform public.admin_require('subscriptions.manage');

  v_plan := (select plan from public.profiles where id = p_user);
  if v_plan is null or v_plan = 'spark' then
    raise exception 'PLAN_NOT_PAID'
      using errcode = '22023',
            detail = 'المستخدم على الباقة المجانية، فعّل له باقة أولاً.',
            hint = 'The user is on the free plan; activate one first.';
  end if;

  return public.admin_apply_plan(p_user, v_plan, p_days, p_amount, p_currency, p_method, p_reference, p_note, null, 'subscription.extended');
end;
$$;

create or replace function public.admin_cancel_plan(p_user uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_previous text;
begin
  perform public.admin_require('subscriptions.manage');

  select plan into v_previous from public.profiles where id = p_user;
  if v_previous is null then
    raise exception 'USER_UNKNOWN'
      using errcode = '22023', detail = 'المستخدم غير موجود.', hint = 'Unknown user.';
  end if;

  update public.profiles
     set plan = 'spark', plan_expires_at = null, updated_at = now()
   where id = p_user;

  update public.subscriptions
     set status = 'canceled', cancel_at_period_end = false, current_period_end = now(), updated_at = now()
   where user_id = p_user and status in ('active', 'trialing', 'past_due');

  perform public.admin_write_audit('subscription.canceled', 'user', p_user::text,
    jsonb_build_object('previous_plan', v_previous, 'note', p_note));

  return jsonb_build_object('ok', true, 'plan', 'spark');
end;
$$;

-- Recording the money and switching the plan on, in one action.
create or replace function public.admin_record_payment(
  p_user uuid,
  p_plan text,
  p_amount numeric,
  p_currency text default 'EGP',
  p_method text default 'other',
  p_reference text default null,
  p_note text default null,
  p_activate boolean default true,
  p_days integer default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_result jsonb;
begin
  perform public.admin_require('payments.manage');

  if p_activate then
    perform public.admin_require('subscriptions.manage');
  end if;

  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'USER_UNKNOWN'
      using errcode = '22023', detail = 'المستخدم غير موجود.', hint = 'Unknown user.';
  end if;

  insert into public.payments (user_id, plan_id, amount, currency, method, reference, note, status, period_days, recorded_by, paid_at)
  values (p_user, nullif(p_plan, ''), coalesce(p_amount, 0), coalesce(p_currency, 'EGP'),
          coalesce(p_method, 'other'), p_reference, p_note,
          case when p_activate then 'confirmed' else 'pending' end,
          p_days, auth.uid(), case when p_activate then now() else null end)
  returning id into v_payment_id;

  perform public.admin_write_audit('payment.recorded', 'payment', v_payment_id::text,
    jsonb_build_object('user_id', p_user, 'plan', p_plan, 'amount', p_amount,
                       'currency', p_currency, 'method', p_method, 'reference', p_reference,
                       'activated', p_activate));

  if p_activate then
    v_result := public.admin_apply_plan(p_user, p_plan, p_days, p_amount, p_currency, p_method, p_reference, p_note, v_payment_id, 'subscription.activated');
    return v_result || jsonb_build_object('payment_id', v_payment_id);
  end if;

  return jsonb_build_object('ok', true, 'payment_id', v_payment_id, 'status', 'pending');
end;
$$;

create or replace function public.admin_payments_list(
  p_query text default null,
  p_status text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_q text := nullif(trim(coalesce(p_query, '')), '');
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total integer;
  v_rows jsonb;
begin
  perform public.admin_require('payments.manage');

  select count(*) into v_total
    from public.payments pay
    join public.profiles p on p.id = pay.user_id
   where (v_q is null or p.email ilike '%' || v_q || '%' or p.name ilike '%' || v_q || '%'
          or pay.reference ilike '%' || v_q || '%')
     and (p_status is null or p_status = '' or pay.status = p_status);

  select coalesce(jsonb_agg(row_json order by created_at desc), '[]'::jsonb) into v_rows
    from (
      select jsonb_build_object(
               'id', pay.id, 'user_id', pay.user_id, 'email', p.email, 'name', p.name,
               'plan_id', pay.plan_id, 'amount', pay.amount, 'currency', pay.currency,
               'method', pay.method, 'reference', pay.reference, 'status', pay.status,
               'note', pay.note, 'period_days', pay.period_days,
               'paid_at', pay.paid_at, 'created_at', pay.created_at,
               'recorded_by_email', (select email from public.profiles where id = pay.recorded_by)
             ) as row_json,
             pay.created_at
        from public.payments pay
        join public.profiles p on p.id = pay.user_id
       where (v_q is null or p.email ilike '%' || v_q || '%' or p.name ilike '%' || v_q || '%'
              or pay.reference ilike '%' || v_q || '%')
         and (p_status is null or p_status = '' or pay.status = p_status)
       order by pay.created_at desc
       limit v_limit offset v_offset
    ) rows;

  return jsonb_build_object('total', v_total, 'limit', v_limit, 'offset', v_offset, 'rows', v_rows);
end;
$$;

-- ------------------------------------------------------------
-- 8. Admins managing admins (root only)
-- ------------------------------------------------------------
create or replace function public.admin_list_admins()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.admin_require('admins.manage');
  perform public.admin_require_root();

  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'user_id', a.user_id, 'email', p.email, 'name', p.name,
             'role', a.role, 'permissions', to_jsonb(a.permissions),
             'is_active', a.is_active, 'created_at', a.created_at,
             'revoked_at', a.revoked_at,
             'created_by_email', (select email from public.profiles where id = a.created_by)
           ) order by a.role, a.created_at)
      from public.admin_users a
      join public.profiles p on p.id = a.user_id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_create_admin(p_email text, p_permissions text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_known text[];
  v_bad text[];
begin
  perform public.admin_require('admins.manage');
  perform public.admin_require_root();

  select id into v_uid from public.profiles where lower(email) = lower(trim(p_email)) limit 1;
  if v_uid is null then
    raise exception 'USER_UNKNOWN'
      using errcode = '22023',
            detail = format('لا يوجد مستخدم مسجّل بالإيميل %s. اطلب منه يسجّل الأول.', p_email),
            hint = format('No account with %s. Ask them to sign up first.', p_email);
  end if;

  select array_agg(x->>'key') into v_known from jsonb_array_elements(public.admin_permission_catalogue()) x;
  select array_agg(perm) into v_bad from unnest(coalesce(p_permissions, '{}'::text[])) perm
   where perm <> all (coalesce(v_known, '{}'::text[]));
  if v_bad is not null then
    raise exception 'PERMISSION_UNKNOWN'
      using errcode = '22023', detail = format('صلاحيات غير معروفة: %s.', array_to_string(v_bad, ', ')),
            hint = format('Unknown permissions: %s.', array_to_string(v_bad, ', '));
  end if;

  insert into public.admin_users (user_id, role, permissions, is_active, created_by)
  values (v_uid, 'admin', coalesce(p_permissions, '{}'::text[]), true, auth.uid())
  on conflict (user_id) do update
    set permissions = excluded.permissions,
        is_active = true,
        revoked_at = null,
        updated_at = now();

  perform public.admin_write_audit('admin.created', 'user', v_uid::text,
    jsonb_build_object('email', p_email, 'permissions', p_permissions));

  return jsonb_build_object('ok', true, 'user_id', v_uid);
end;
$$;

create or replace function public.admin_update_admin(p_user uuid, p_permissions text[], p_is_active boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  perform public.admin_require('admins.manage');
  perform public.admin_require_root();

  select role into v_role from public.admin_users where user_id = p_user;
  if v_role is null then
    raise exception 'ADMIN_UNKNOWN'
      using errcode = '22023', detail = 'هذا المستخدم ليس أدمن.', hint = 'That user is not an admin.';
  end if;
  if v_role = 'root' and not coalesce(p_is_active, true) then
    raise exception 'ADMIN_ROOT_PROTECTED'
      using errcode = '42501',
            detail = 'لا يمكن تعطيل حساب المالك. غيّر المالك من قاعدة البيانات لو لازم.',
            hint = 'The root owner cannot be deactivated here.';
  end if;

  update public.admin_users
     set permissions = coalesce(p_permissions, permissions),
         is_active = coalesce(p_is_active, is_active),
         revoked_at = case when coalesce(p_is_active, true) then null else now() end,
         updated_at = now()
   where user_id = p_user;

  perform public.admin_write_audit('admin.updated', 'user', p_user::text,
    jsonb_build_object('permissions', p_permissions, 'is_active', p_is_active));

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_revoke_admin(p_user uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  perform public.admin_require('admins.manage');
  perform public.admin_require_root();

  select role into v_role from public.admin_users where user_id = p_user;
  if v_role is null then
    raise exception 'ADMIN_UNKNOWN'
      using errcode = '22023', detail = 'هذا المستخدم ليس أدمن.', hint = 'That user is not an admin.';
  end if;
  if v_role = 'root' then
    raise exception 'ADMIN_ROOT_PROTECTED'
      using errcode = '42501', detail = 'لا يمكن إلغاء حساب المالك.',
            hint = 'The root owner cannot be revoked here.';
  end if;

  update public.admin_users
     set is_active = false, revoked_at = now(), updated_at = now()
   where user_id = p_user;

  perform public.admin_write_audit('admin.revoked', 'user', p_user::text,
    jsonb_build_object('note', p_note));

  return jsonb_build_object('ok', true);
end;
$$;

-- ------------------------------------------------------------
-- 9. Contact details and the audit log
-- ------------------------------------------------------------
create or replace function public.admin_update_user(
  p_user uuid,
  p_name text default null,
  p_phone text default null,
  p_address text default null,
  p_city text default null,
  p_country text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_before jsonb;
begin
  perform public.admin_require('users.update');

  select jsonb_build_object('name', name, 'phone', phone, 'address', address, 'city', city, 'country', country)
    into v_before
    from public.profiles where id = p_user;

  if v_before is null then
    raise exception 'USER_UNKNOWN'
      using errcode = '22023', detail = 'المستخدم غير موجود.', hint = 'Unknown user.';
  end if;

  update public.profiles
     set name = coalesce(nullif(trim(p_name), ''), name),
         phone = coalesce(nullif(trim(p_phone), ''), phone),
         address = coalesce(nullif(trim(p_address), ''), address),
         city = coalesce(nullif(trim(p_city), ''), city),
         country = coalesce(nullif(trim(p_country), ''), country),
         updated_at = now()
   where id = p_user;

  perform public.admin_write_audit('user.updated', 'user', p_user::text,
    jsonb_build_object('before', v_before, 'note', p_note));

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_audit_list(
  p_actor text default null,
  p_action text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor text := nullif(trim(coalesce(p_actor, '')), '');
  v_action text := nullif(trim(coalesce(p_action, '')), '');
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_total integer;
  v_rows jsonb;
begin
  perform public.admin_require('audit.read');

  select count(*) into v_total
    from public.admin_audit_log
   where (v_actor is null or actor_email ilike '%' || v_actor || '%')
     and (v_action is null or action ilike '%' || v_action || '%');

  select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc), '[]'::jsonb) into v_rows
    from (
      select * from public.admin_audit_log
       where (v_actor is null or actor_email ilike '%' || v_actor || '%')
         and (v_action is null or action ilike '%' || v_action || '%')
       order by created_at desc
       limit v_limit offset v_offset
    ) a;

  return jsonb_build_object('total', v_total, 'limit', v_limit, 'offset', v_offset, 'rows', v_rows);
end;
$$;

-- ------------------------------------------------------------
-- 10. The learner's own side of the payment flow
-- ------------------------------------------------------------
-- What the pricing page calls when someone sends a Vodafone Cash / InstaPay /
-- Fawry transfer. It files a pending payment for the owner to confirm; it
-- never switches a plan on by itself.
create or replace function public.submit_payment_request(
  p_plan text,
  p_cycle text default 'yearly',
  p_method text default 'instapay',
  p_reference text default null,
  p_amount numeric default 0,
  p_currency text default 'EGP'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED'
      using errcode = '42501', detail = 'يجب تسجيل الدخول.', hint = 'Sign in first.';
  end if;

  if p_plan not in ('flow', 'fluent', 'guardian') then
    raise exception 'PLAN_UNKNOWN'
      using errcode = '22023', detail = 'الباقة غير صحيحة.', hint = 'Unknown plan.';
  end if;

  if length(trim(coalesce(p_reference, ''))) < 4 then
    raise exception 'REFERENCE_REQUIRED'
      using errcode = '22023',
            detail = 'اكتب رقم عملية التحويل أو رقم الموبايل اللي حوّلت منه.',
            hint = 'Enter the transfer reference or the sending phone number.';
  end if;

  insert into public.payments (user_id, plan_id, amount, currency, method, reference, status, period_days, note)
  values (v_user, p_plan, coalesce(p_amount, 0), coalesce(p_currency, 'EGP'),
          case when p_method in ('vodafone_cash','instapay','fawry','bank_transfer','card','other')
               then p_method else 'other' end,
          trim(p_reference), 'pending',
          case when p_cycle = 'monthly' then 30 when p_cycle = 'yearly' then 365 else null end,
          'طلب تحويل من صفحة الأسعار (' || coalesce(p_cycle, '') || ')')
  returning id into v_id;

  return jsonb_build_object('ok', true, 'payment_id', v_id, 'status', 'pending',
                            'message', 'تم استلام طلب التحويل وسيتم تفعيل الباقة بعد المراجعة.');
end;
$$;

-- ------------------------------------------------------------
-- 11. Lock the tables down: the functions above are the only door
-- ------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.payments enable row level security;
alter table public.platform_settings enable row level security;

-- No policies at all: neither the anon nor the authenticated role can read or
-- write these tables directly. The SECURITY DEFINER functions do the reading
-- and writing, after checking the caller's permission.
revoke all on table public.admin_users from anon, authenticated;
revoke all on table public.admin_audit_log from anon, authenticated;
revoke all on table public.payments from anon, authenticated;
revoke all on table public.platform_settings from anon, authenticated;

-- The learner may see his own payments and nothing else.
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own" on public.payments
  for select using (auth.uid() = user_id);

-- The audit log is append-only: no update or delete is granted to anyone but
-- the service role, and the functions only ever insert.
revoke update, delete on table public.admin_audit_log from public, anon, authenticated;
revoke update, delete on table public.payments from anon, authenticated;

-- ------------------------------------------------------------
-- 12. Who may call what
-- ------------------------------------------------------------
revoke all on function public.admin_permission_catalogue() from public, anon;
grant execute on function public.admin_permission_catalogue() to authenticated, service_role;

revoke all on function public.admin_is_root() from public, anon;
grant execute on function public.admin_is_root() to authenticated, service_role;

revoke all on function public.admin_can(text) from public, anon;
grant execute on function public.admin_can(text) to authenticated, service_role;

revoke all on function public.admin_require(text) from public, anon, authenticated;
revoke all on function public.admin_require_root() from public, anon, authenticated;
revoke all on function public.admin_write_audit(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.admin_apply_plan(uuid, text, integer, numeric, text, text, text, text, uuid, text) from public, anon, authenticated;

revoke all on function public.claim_root() from public, anon;
grant execute on function public.claim_root() to authenticated, service_role;

revoke all on function public.admin_me() from public, anon;
grant execute on function public.admin_me() to authenticated, service_role;

revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated, service_role;

revoke all on function public.admin_users_search(text, text, integer, integer) from public, anon;
grant execute on function public.admin_users_search(text, text, integer, integer) to authenticated, service_role;

revoke all on function public.admin_user_detail(uuid) from public, anon;
grant execute on function public.admin_user_detail(uuid) to authenticated, service_role;

revoke all on function public.admin_activate_plan(uuid, text, integer, numeric, text, text, text, text) from public, anon;
grant execute on function public.admin_activate_plan(uuid, text, integer, numeric, text, text, text, text) to authenticated, service_role;

revoke all on function public.admin_extend_plan(uuid, integer, numeric, text, text, text, text) from public, anon;
grant execute on function public.admin_extend_plan(uuid, integer, numeric, text, text, text, text) to authenticated, service_role;

revoke all on function public.admin_cancel_plan(uuid, text) from public, anon;
grant execute on function public.admin_cancel_plan(uuid, text) to authenticated, service_role;

revoke all on function public.admin_record_payment(uuid, text, numeric, text, text, text, text, boolean, integer) from public, anon;
grant execute on function public.admin_record_payment(uuid, text, numeric, text, text, text, text, boolean, integer) to authenticated, service_role;

revoke all on function public.admin_payments_list(text, text, integer, integer) from public, anon;
grant execute on function public.admin_payments_list(text, text, integer, integer) to authenticated, service_role;

revoke all on function public.admin_list_admins() from public, anon;
grant execute on function public.admin_list_admins() to authenticated, service_role;

revoke all on function public.admin_create_admin(text, text[]) from public, anon;
grant execute on function public.admin_create_admin(text, text[]) to authenticated, service_role;

revoke all on function public.admin_update_admin(uuid, text[], boolean) from public, anon;
grant execute on function public.admin_update_admin(uuid, text[], boolean) to authenticated, service_role;

revoke all on function public.admin_revoke_admin(uuid, text) from public, anon;
grant execute on function public.admin_revoke_admin(uuid, text) to authenticated, service_role;

revoke all on function public.admin_update_user(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_update_user(uuid, text, text, text, text, text, text) to authenticated, service_role;

revoke all on function public.admin_audit_list(text, text, integer, integer) from public, anon;
grant execute on function public.admin_audit_list(text, text, integer, integer) to authenticated, service_role;

revoke all on function public.submit_payment_request(text, text, text, text, numeric, text) from public, anon;
grant execute on function public.submit_payment_request(text, text, text, text, numeric, text) to authenticated, service_role;

commit;

-- ============================================================
--  Rollback: supabase/migrations/rollback/024_admin_panel_rollback.sql
-- ============================================================
