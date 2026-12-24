-- ============================================================
--  Rollback for 017_plans_and_entitlements.sql
--
--  Removes the plan enforcement layer and puts the database back exactly as
--  008 left it. Running this on a live database drops the usage counters, so
--  every learner starts their current period again; nothing else is lost.
--  The plan each learner already paid for stays on profiles.plan.
-- ============================================================

begin;

drop trigger if exists certificates_plan_entitlement on public.certificates;
drop function if exists public.enforce_certificate_entitlement();

drop trigger if exists vocabulary_plan_cap on public.vocabulary;
drop function if exists public.enforce_vocab_cap();

drop trigger if exists user_languages_plan_slots on public.user_languages;
drop function if exists public.enforce_language_slots();

do $$
declare
  v_table text;
begin
  foreach v_table in array array['stories', 'podcasts', 'lessons', 'movie_clips', 'content_items'] loop
    if to_regclass('public.' || v_table) is not null then
      execute format('drop policy if exists "%s_read_within_plan" on public.%I', v_table, v_table);
    end if;
  end loop;
end $$;

drop function if exists public.quota_status(text);
drop function if exists public.consume_quota(text, integer);
drop function if exists public.quota_period_end(text);
drop function if exists public.quota_period_start(text);
drop function if exists public.plan_limit(text, text);
drop function if exists public.my_max_level();
drop function if exists public.my_plan();
drop function if exists public.effective_plan(uuid);
drop function if exists public.expire_plans();
drop function if exists public.level_rank(text);

drop table if exists public.usage_counters;
drop table if exists public.plan_limits;
drop table if exists public.plans;

drop index if exists public.idx_profiles_plan_expires;

alter table public.profiles
  drop column if exists phone,
  drop column if exists address,
  drop column if exists city,
  drop column if exists country,
  drop column if exists signup_meta;

-- The signup trigger goes back to the 001 version.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

commit;
