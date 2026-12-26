-- 030_protect_profile_plan_columns.sql
-- Security fix (P0): public.profiles has profiles_update_own allowing users to
-- update their own profile fields (name, active_language, onboarding_completed,
-- study_plan, etc.). Without a column guard, a signed-in user could PATCH their
-- own `plan` or `plan_expires_at` via Supabase REST and self-upgrade to lifetime
-- Guardian for free, because public.effective_plan(uuid) reads profiles.plan.
--
-- This trigger preserves normal client-side profile updates while blocking any
-- client (authenticated/anon) from modifying `plan`, `plan_expires_at`, or `email`.
-- Server-side webhooks and admin operations run with service_role / postgres and
-- continue to work untouched.

CREATE OR REPLACE FUNCTION public.protect_profile_plan_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
BEGIN
  -- Allow server-side service_role, postgres superuser, and internal SQL migrations
  IF v_jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.plan IS DISTINCT FROM OLD.plan
     OR NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at THEN
    RAISE EXCEPTION 'PLAN_COLUMN_PROTECTED: Only server billing webhooks or admins may modify subscription plan fields.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'EMAIL_COLUMN_PROTECTED: Update your email through Supabase Auth.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_plan_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_plan_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_plan_columns();
