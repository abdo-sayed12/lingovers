-- ============================================================
--  LingoVers · 025 · The certificate ladder
--
--  Until now the certificate was binary: Fluent and above, nobody else. That
--  withheld the product's proudest feature from every beginner, at the exact
--  level where a first certificate matters most.
--
--  The ladder, as decided:
--    Spark            completion card inside the app (no certificate, no file)
--    Flow             a completion certificate the learner downloads and shows
--    Fluent/Guardian  the verifiable certificate: the public /verify page and
--                     the signature, which is what lets someone else check it
--
--  plans.certificate_tier carries the tier; certificates.verification_tier is
--  stamped on each row by the trigger from the plan in force, so a Flow learner
--  cannot end up with a publicly verifiable row.
--
--  Existing certificates are kept and marked 'verifiable': they were issued
--  under the old rule, which only allowed them from Fluent up, so nothing is
--  revoked and nothing is downgraded.
--
--  Safe on production data: additive columns, an UPDATE of plan metadata and a
--  backfill of the new column. No learner row is deleted.
-- ============================================================

begin;

alter table public.plans
  add column if not exists certificate_tier text not null default 'none'
    check (certificate_tier in ('none', 'downloadable', 'verifiable'));

update public.plans
   set certificate_tier = case id
         when 'spark' then 'none'
         when 'flow' then 'downloadable'
         when 'fluent' then 'verifiable'
         when 'guardian' then 'verifiable'
         else 'none'
       end,
       certificate_allowed = (id in ('flow', 'fluent', 'guardian'))
 where true;

alter table public.certificates
  add column if not exists verification_tier text
    check (verification_tier in ('downloadable', 'verifiable'));

-- Everything already issued was checkable by a third party; keep it that way.
update public.certificates
   set verification_tier = 'verifiable'
 where verification_tier is null;

create index if not exists idx_certificates_tier
  on public.certificates (verification_tier, issued_at desc);

-- Which tier a learner's plan earns right now.
create or replace function public.certificate_tier_for(p_user uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.certificate_tier from public.plans p where p.id = public.effective_plan(p_user)),
    'none'
  );
$$;

-- The gate: no tier, no row. Flow and up pass, and the row is stamped with
-- the tier that actually issued it.
create or replace function public.enforce_certificate_entitlement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan text;
  v_tier text;
begin
  v_plan := public.effective_plan(new.user_id);
  v_tier := public.certificate_tier_for(new.user_id);

  if v_tier = 'none' then
    raise exception 'PLAN_CERTIFICATE_REQUIRED'
      using errcode = 'P0001',
            detail = format('شهادة الإتمام متاحة من باقة Flow وطالع. باقتك الحالية: %s — عندك بطاقة إنجاز داخل التطبيق.', v_plan),
            hint = format('Certificates start at Flow. Current plan: %s — Spark has an in-app completion card.', v_plan);
  end if;

  -- The plan decides what the row is, never the caller.
  new.verification_tier := v_tier;
  if v_tier = 'downloadable' then
    new.is_public := false;
  end if;

  return new;
end;
$$;

revoke all on function public.certificate_tier_for(uuid) from public, anon;
grant execute on function public.certificate_tier_for(uuid) to authenticated, service_role;

commit;
