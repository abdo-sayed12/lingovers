-- ============================================================
--  Rollback for 026_certificate_ladder.sql
--  Puts the certificate back to a single Fluent-and-up gate. Rows keep the
--  verification_tier they were stamped with; dropping the column removes it.
-- ============================================================

begin;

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

update public.plans
   set certificate_allowed = (id in ('fluent', 'guardian')),
       certificate_tier = 'none';

drop function if exists public.certificate_tier_for(uuid);
drop index if exists public.idx_certificates_tier;
alter table public.certificates drop column if exists verification_tier;
alter table public.plans drop column if exists certificate_tier;

commit;
