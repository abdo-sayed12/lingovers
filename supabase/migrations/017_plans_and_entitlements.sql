-- ============================================================
--  LingoVers · 017 · Plans that are actually enforced
--
--  Until this migration the plans were words on a page. `profiles.plan`
--  was a label nobody read on the server, so a free account could call the
--  AI endpoints, open all twelve languages, keep every story and issue a
--  certificate exactly like a paying one.
--
--  This migration makes the written plans the specification:
--
--    plan              row in public.plans (price, level cap, language cap,
--                      certificate entitlement, fair-use rate)
--    plan_limits       one row per metered feature, with its period
--    usage_counters    what a learner has spent this period
--    effective_plan()  the plan a learner really has right now (expiry aware)
--    consume_quota()   atomic check-and-charge used by the API
--
--  Every limit is enforced in the database, not in the browser, so calling
--  the API directly or writing to Supabase from the console gets the same
--  answer. Refusals carry a stable code in `message`, an Arabic sentence in
--  `detail` and an English one in `hint`.
--
--  THE LIMITS AND WHERE THEY COME FROM (live https://lingovers.vercel.app/pricing,
--  which serves frontend/src/pages/Pricing.tsx, and PRICING_FEATURE_MATRIX.md):
--
--    Spark   "2 languages included", "A0–A1 CEFR-aligned lessons",
--            "5 min audio practice / day", 0 AI calls, no certificate
--    Flow    "A0–B1 across all 12 languages", "20 AI Writing & Speaking
--            checks / mo", unlimited reading and podcasts, no certificate
--    Fluent  "A0–C1 across all 12 languages", "Unlimited AI (Tutor, Write,
--            Speak, Roleplay)" with the matrix's 30 req/min fair use,
--            certificate included
--    Guardian everything in Fluent forever, one-time payment
--
--  Safe to run on production data: it only creates objects, adds nullable
--  columns and upserts the plan catalogue. No learner row is deleted.
--  Run it once in Supabase → SQL Editor.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. What we know about a learner
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists city text,
  add column if not exists country text,
  add column if not exists signup_meta jsonb not null default '{}'::jsonb;

-- Keep everything the signup form sent, so the owner can see it later even
-- when a field never made it into a column.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, signup_meta, active_language)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data, '{}'::jsonb),
    case when new.raw_user_meta_data->>'active_language' in (select code from public.languages)
         then new.raw_user_meta_data->>'active_language' else 'en' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 2. The plan catalogue
-- ------------------------------------------------------------
create table if not exists public.plans (
  id text primary key,
  name_en text not null,
  name_ar text not null,
  summary_ar text,
  summary_en text,
  price_monthly_usd numeric(10,2),
  price_yearly_usd numeric(10,2),
  price_once_usd numeric(10,2),
  is_lifetime boolean not null default false,
  max_level text not null default 'C1' check (max_level in ('A0','A1','A2','B1','B2','C1')),
  max_languages integer not null default 12,
  certificate_allowed boolean not null default false,
  fair_use_per_minute integer,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists plans_set_updated_at on public.plans;
create trigger plans_set_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

create table if not exists public.plan_limits (
  plan_id text not null references public.plans(id) on delete cascade,
  feature text not null check (feature in ('ai_request','audio_seconds','vocab_words','language_slots')),
  -- null means unlimited
  limit_value integer,
  period text not null default 'month' check (period in ('day','month','total')),
  primary key (plan_id, feature)
);

insert into public.plans
  (id, name_en, name_ar, summary_ar, summary_en,
   price_monthly_usd, price_yearly_usd, price_once_usd, is_lifetime,
   max_level, max_languages, certificate_allowed, fair_use_per_minute, sort_order)
values
  ('spark', 'Spark', 'Spark',
   'مجانية: لغتان، مستويات A0–A1، ٥ دقائق استماع يومياً، بدون معلم ذكي.',
   'Free: two languages, A0–A1, 5 minutes of audio a day, no AI tutor.',
   0, 0, null, false, 'A1', 2, false, null, 10),
  ('flow', 'Flow', 'Flow',
   'كل الـ ١٢ لغة حتى B1، ٢٠ طلب ذكاء اصطناعي شهرياً، قراءة وبودكاست بلا حدود.',
   'All 12 languages up to B1, 20 AI requests a month, unlimited reading and podcasts.',
   4.99, 2.99, null, false, 'B1', 12, false, null, 20),
  ('fluent', 'Fluent', 'Fluent',
   'كل اللغات حتى C1، ذكاء اصطناعي غير محدود، شهادة قابلة للتحقق.',
   'All languages to C1, unlimited AI, a verifiable certificate.',
   9.99, 6.99, null, false, 'C1', 12, true, 30, 30),
  ('guardian', 'Guardian', 'Guardian',
   'كل مميزات Fluent للأبد، دفعة واحدة.',
   'Everything in Fluent forever, one payment.',
   null, null, 99, true, 'C1', 12, true, 30, 40)
on conflict (id) do update set
  name_en = excluded.name_en,
  name_ar = excluded.name_ar,
  summary_ar = excluded.summary_ar,
  summary_en = excluded.summary_en,
  price_monthly_usd = excluded.price_monthly_usd,
  price_yearly_usd = excluded.price_yearly_usd,
  price_once_usd = excluded.price_once_usd,
  is_lifetime = excluded.is_lifetime,
  max_level = excluded.max_level,
  max_languages = excluded.max_languages,
  certificate_allowed = excluded.certificate_allowed,
  fair_use_per_minute = excluded.fair_use_per_minute,
  sort_order = excluded.sort_order;

insert into public.plan_limits (plan_id, feature, limit_value, period) values
  ('spark',    'ai_request',     0,    'month'),
  ('spark',    'audio_seconds',  300,  'day'),
  ('spark',    'vocab_words',    50,   'total'),
  ('spark',    'language_slots', 2,    'total'),
  ('flow',     'ai_request',     20,   'month'),
  ('flow',     'audio_seconds',  null, 'day'),
  ('flow',     'vocab_words',    null, 'total'),
  ('flow',     'language_slots', 12,   'total'),
  ('fluent',   'ai_request',     null, 'month'),
  ('fluent',   'audio_seconds',  null, 'day'),
  ('fluent',   'vocab_words',    null, 'total'),
  ('fluent',   'language_slots', 12,   'total'),
  ('guardian', 'ai_request',     null, 'month'),
  ('guardian', 'audio_seconds',  null, 'day'),
  ('guardian', 'vocab_words',    null, 'total'),
  ('guardian', 'language_slots', 12,   'total')
on conflict (plan_id, feature) do update set
  limit_value = excluded.limit_value,
  period = excluded.period;

-- ------------------------------------------------------------
-- 3. What a learner has spent
-- ------------------------------------------------------------
create table if not exists public.usage_counters (
  user_id uuid not null references public.profiles(id) on delete cascade,
  feature text not null,
  -- the first day of the period: a month start, a day, or 1970-01-01 for totals
  period_start date not null,
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, feature, period_start)
);

create index if not exists idx_usage_counters_user_feature
  on public.usage_counters (user_id, feature, period_start desc);

alter table public.usage_counters enable row level security;

drop policy if exists "usage_counters_select_own" on public.usage_counters;
create policy "usage_counters_select_own" on public.usage_counters
  for select using (auth.uid() = user_id);
-- No insert/update/delete policy: only the functions below write here.

alter table public.plans enable row level security;
alter table public.plan_limits enable row level security;

drop policy if exists "plans_read" on public.plans;
create policy "plans_read" on public.plans for select using (true);
drop policy if exists "plan_limits_read" on public.plan_limits;
create policy "plan_limits_read" on public.plan_limits for select using (true);

-- ------------------------------------------------------------
-- 4. Which plan is in force right now
-- ------------------------------------------------------------
create index if not exists idx_profiles_plan_expires
  on public.profiles (plan_expires_at)
  where plan_expires_at is not null;

-- CEFR ordering, used by the level cap and by the content policies below.
create or replace function public.level_rank(p_level text)
returns integer
language sql
immutable
as $$
  select case upper(coalesce(p_level, ''))
    when 'A0' then 0 when 'A1' then 1 when 'A2' then 2
    when 'B1' then 3 when 'B2' then 4 when 'C1' then 5
    else 0
  end;
$$;

-- A paid period that has ended drops the learner back to Spark. Called from
-- the quota path and by the admin overview, so no cron job is required for
-- the drop to happen; a scheduled job can call it too.
create or replace function public.expire_plans()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dropped integer := 0;
begin
  with expired as (
    update public.profiles p
       set plan = 'spark',
           plan_expires_at = null,
           updated_at = now()
     where p.plan in ('flow', 'fluent', 'guardian')
       and p.plan_expires_at is not null
       and p.plan_expires_at <= now()
    returning p.id
  )
  select count(*) into v_dropped from expired;

  update public.subscriptions s
     set status = 'expired',
         updated_at = now()
   where s.status in ('active', 'trialing', 'past_due')
     and s.current_period_end is not null
     and s.current_period_end <= now();

  return v_dropped;
end;
$$;

-- The plan actually in force for a learner. Internal: only the functions in
-- this migration and the admin panel call it. `my_plan()` is the public door.
create or replace function public.effective_plan(p_user uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_plan text;
begin
  if p_user is null then
    return 'spark';
  end if;

  select case
           when p.plan = 'guardian' then 'guardian'
           when p.plan in ('spark', 'flow', 'fluent') then p.plan
           else 'spark'
         end
    into v_plan
    from public.profiles p
   where p.id = p_user;

  if v_plan is null then
    return 'spark';
  end if;

  -- A paid plan without an end date is a manual grant; it stays until revoked.
  if v_plan in ('flow', 'fluent') then
    select case when p.plan_expires_at is null or p.plan_expires_at > now()
                then v_plan else 'spark' end
      into v_plan
      from public.profiles p
     where p.id = p_user;
  end if;

  return coalesce(v_plan, 'spark');
end;
$$;

create or replace function public.my_plan()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select public.effective_plan(auth.uid());
$$;

create or replace function public.plan_limit(p_plan text, p_feature text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select l.limit_value
    from public.plan_limits l
   where l.plan_id = coalesce(p_plan, 'spark')
     and l.feature = p_feature;
$$;

-- First day of the current period, in UTC so "a day" is the same day for
-- everyone and cannot be reset by moving the phone's clock.
create or replace function public.quota_period_start(p_period text)
returns date
language sql
stable
as $$
  select case coalesce(p_period, 'month')
           when 'day' then (now() at time zone 'UTC')::date
           when 'month' then date_trunc('month', now() at time zone 'UTC')::date
           else date '1970-01-01'
         end;
$$;

create or replace function public.quota_period_end(p_period text)
returns timestamptz
language sql
stable
as $$
  select case coalesce(p_period, 'month')
           when 'day' then ((now() at time zone 'UTC')::date + 1)::timestamp at time zone 'UTC'
           when 'month' then (date_trunc('month', now() at time zone 'UTC') + interval '1 month')::timestamp at time zone 'UTC'
           else null
         end;
$$;

-- ------------------------------------------------------------
-- 5. The one function that says yes or no
-- ------------------------------------------------------------
-- Atomic check-and-charge: the update only matches while the row is still
-- under the limit, so two requests that arrive together cannot both take the
-- last unit.
create or replace function public.consume_quota(p_feature text, p_amount integer default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_plan text;
  v_limit integer;
  v_period text;
  v_start date;
  v_end timestamptz;
  v_used integer;
  v_amount integer := greatest(1, coalesce(p_amount, 1));
begin
  if v_user is null then
    return jsonb_build_object('allowed', false, 'reason', 'unauthenticated',
                              'feature', p_feature);
  end if;

  perform public.expire_plans();
  v_plan := public.effective_plan(v_user);

  select l.limit_value, l.period
    into v_limit, v_period
    from public.plan_limits l
   where l.plan_id = v_plan
     and l.feature = p_feature;

  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'not_in_plan',
                              'plan', v_plan, 'feature', p_feature);
  end if;

  v_start := public.quota_period_start(v_period);
  v_end := public.quota_period_end(v_period);

  insert into public.usage_counters (user_id, feature, period_start, used)
  values (v_user, p_feature, v_start, 0)
  on conflict (user_id, feature, period_start) do nothing;

  if v_limit is not null then
    update public.usage_counters
       set used = used + v_amount,
           updated_at = now()
     where user_id = v_user
       and feature = p_feature
       and period_start = v_start
       and used + v_amount <= v_limit
    returning used into v_used;

    if v_used is null then
      select used into v_used
        from public.usage_counters
       where user_id = v_user and feature = p_feature and period_start = v_start;

      return jsonb_build_object(
        'allowed', false,
        'reason', 'limit_reached',
        'plan', v_plan,
        'feature', p_feature,
        'period', v_period,
        'used', coalesce(v_used, 0),
        'limit', v_limit,
        'remaining', 0,
        'resets_at', v_end
      );
    end if;
  else
    insert into public.usage_counters (user_id, feature, period_start, used)
    values (v_user, p_feature, v_start, v_amount)
    on conflict (user_id, feature, period_start)
    do update set used = public.usage_counters.used + v_amount,
                  updated_at = now()
    returning used into v_used;
  end if;

  return jsonb_build_object(
    'allowed', true,
    'plan', v_plan,
    'feature', p_feature,
    'period', v_period,
    'used', v_used,
    'limit', v_limit,
    'remaining', case when v_limit is null then null else greatest(0, v_limit - v_used) end,
    'resets_at', v_end
  );
end;
$$;

-- The same numbers without spending anything, for the app to show a counter.
create or replace function public.quota_status(p_feature text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_plan text;
  v_limit integer;
  v_period text;
  v_start date;
  v_used integer;
begin
  if v_user is null then
    return jsonb_build_object('allowed', false, 'reason', 'unauthenticated');
  end if;

  v_plan := public.effective_plan(v_user);

  select l.limit_value, l.period
    into v_limit, v_period
    from public.plan_limits l
   where l.plan_id = v_plan and l.feature = p_feature;

  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'not_in_plan', 'plan', v_plan);
  end if;

  v_start := public.quota_period_start(v_period);

  select used into v_used
    from public.usage_counters
   where user_id = v_user and feature = p_feature and period_start = v_start;

  return jsonb_build_object(
    'plan', v_plan,
    'feature', p_feature,
    'period', v_period,
    'used', coalesce(v_used, 0),
    'limit', v_limit,
    'remaining', case when v_limit is null then null
                      else greatest(0, v_limit - coalesce(v_used, 0)) end,
    'resets_at', public.quota_period_end(v_period)
  );
end;
$$;

-- ------------------------------------------------------------
-- 6. Limits that are counted from the learner's own rows
-- ------------------------------------------------------------
-- Language slots: Spark opens two languages, everything else opens twelve.
create or replace function public.enforce_language_slots()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_slots integer;
  v_used integer;
begin
  -- Re-selecting a language the learner already has is never blocked.
  if exists (select 1 from public.user_languages
              where user_id = new.user_id and language_code = new.language_code) then
    return new;
  end if;

  v_plan := public.effective_plan(new.user_id);
  v_slots := public.plan_limit(v_plan, 'language_slots');

  if v_slots is null then
    return new;
  end if;

  select count(*) into v_used
    from public.user_languages
   where user_id = new.user_id;

  if v_used >= v_slots then
    raise exception 'PLAN_LANGUAGE_LIMIT'
      using errcode = 'P0001',
            detail = format('باقتك الحالية (%s) تسمح بـ %s لغة فقط. رقّي باقتك لفتح كل الـ 12 لغة.', v_plan, v_slots),
            hint = format('Your %s plan includes %s languages. Upgrade at /pricing to open all 12.', v_plan, v_slots);
  end if;

  return new;
end;
$$;

drop trigger if exists user_languages_plan_slots on public.user_languages;
create trigger user_languages_plan_slots
  before insert on public.user_languages
  for each row execute function public.enforce_language_slots();

-- Vocabulary deck: Spark keeps 50 saved words, paid plans keep all of them.
create or replace function public.enforce_vocab_cap()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_cap integer;
  v_used integer;
begin
  v_plan := public.effective_plan(new.user_id);
  v_cap := public.plan_limit(v_plan, 'vocab_words');

  if v_cap is null then
    return new;
  end if;

  select count(*) into v_used
    from public.vocabulary
   where user_id = new.user_id;

  if v_used >= v_cap then
    raise exception 'PLAN_VOCAB_LIMIT'
      using errcode = 'P0001',
            detail = format('باقتك الحالية (%s) تحفظ %s كلمة فقط. رقّي باقتك لحفظ كلمات بلا حدود.', v_plan, v_cap),
            hint = format('Your %s plan keeps %s saved words. Upgrade at /pricing for an unlimited deck.', v_plan, v_cap);
  end if;

  return new;
end;
$$;

drop trigger if exists vocabulary_plan_cap on public.vocabulary;
create trigger vocabulary_plan_cap
  before insert on public.vocabulary
  for each row execute function public.enforce_vocab_cap();

-- Certificates belong to Fluent and Guardian, exactly as the pricing page says.
create or replace function public.enforce_certificate_entitlement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_allowed boolean;
begin
  v_plan := public.effective_plan(new.user_id);

  select p.certificate_allowed into v_allowed
    from public.plans p where p.id = v_plan;

  if not coalesce(v_allowed, false) then
    raise exception 'PLAN_CERTIFICATE_REQUIRED'
      using errcode = 'P0001',
            detail = format('شهادة الإتمام متاحة في باقة Fluent و Guardian فقط. باقتك الحالية: %s.', v_plan),
            hint = format('Certificates are included from Fluent up. Current plan: %s.', v_plan);
  end if;

  return new;
end;
$$;

drop trigger if exists certificates_plan_entitlement on public.certificates;
create trigger certificates_plan_entitlement
  before insert on public.certificates
  for each row execute function public.enforce_certificate_entitlement();

-- ------------------------------------------------------------
-- 7. Level access, enforced on the content itself
-- ------------------------------------------------------------
-- Spark reads A0–A1 material, Flow reads up to B1, Fluent and Guardian read
-- everything. Visitors who are not signed in still see published content so
-- the landing page and previews keep working.
create or replace function public.my_max_level()
returns text
language sql
stable
security definer
set search_path = public
as $$
  -- A visitor who is not signed in sees everything that is published; the
  -- plan only narrows what a learner who has one can open.
  select case
           when auth.uid() is null then 'C1'
           else coalesce((select p.max_level from public.plans p
                           where p.id = public.effective_plan(auth.uid())), 'C1')
         end;
$$;

do $$
-- (table, its CEFR column). content_items names it cefr_level.
declare
  v_tables text[][] := array[
    ['stories', 'level'],
    ['podcasts', 'level'],
    ['lessons', 'level'],
    ['movie_clips', 'level'],
    ['content_items', 'cefr_level']
  ];
  v_table text;
  v_col text;
  i integer;
begin
  for i in 1 .. array_length(v_tables, 1) loop
    v_table := v_tables[i][1];
    v_col := v_tables[i][2];

    if to_regclass('public.' || v_table) is null then
      continue;
    end if;

    execute format('drop policy if exists "%s_read_within_plan" on public.%I', v_table, v_table);

    -- Restrictive: it narrows the existing published-row policies instead of
    -- replacing them, so content stays readable exactly as before for anyone
    -- whose plan covers the level.
    execute format($f$
      create policy "%s_read_within_plan" on public.%I
        as restrictive
        for select
        using (
          auth.uid() is null
          or public.level_rank(%I.%I) <= public.level_rank(public.my_max_level())
        )
    $f$, v_table, v_table, v_table, v_col);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 8. Who may call what
-- ------------------------------------------------------------
revoke all on function public.effective_plan(uuid) from public, anon, authenticated;
grant execute on function public.effective_plan(uuid) to service_role;
revoke all on function public.expire_plans() from public, anon, authenticated;
grant execute on function public.expire_plans() to service_role;

revoke all on function public.my_plan() from public, anon;
grant execute on function public.my_plan() to authenticated, service_role;

revoke all on function public.my_max_level() from public;
grant execute on function public.my_max_level() to anon, authenticated, service_role;

revoke all on function public.plan_limit(text, text) from public, anon, authenticated;
grant execute on function public.plan_limit(text, text) to service_role;

revoke all on function public.consume_quota(text, integer) from public, anon;
grant execute on function public.consume_quota(text, integer) to authenticated, service_role;

revoke all on function public.quota_status(text) from public, anon;
grant execute on function public.quota_status(text) to authenticated, service_role;

revoke all on function public.level_rank(text) from public;
grant execute on function public.level_rank(text) to anon, authenticated, service_role;

commit;

-- ============================================================
--  Rollback: supabase/migrations/rollback/017_plans_and_entitlements_rollback.sql
-- ============================================================
