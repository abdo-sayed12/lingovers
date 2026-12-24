-- ============================================================
--  Rollback for 018_admin_panel.sql
--
--  Removes the panel's tables and functions. The audit log goes with it: if
--  you need the record, export public.admin_audit_log first.
-- ============================================================

begin;

drop function if exists public.submit_payment_request(text, text, text, text, numeric, text);
drop function if exists public.admin_audit_list(text, text, integer, integer);
drop function if exists public.admin_update_user(uuid, text, text, text, text, text, text);
drop function if exists public.admin_revoke_admin(uuid, text);
drop function if exists public.admin_update_admin(uuid, text[], boolean);
drop function if exists public.admin_create_admin(text, text[]);
drop function if exists public.admin_list_admins();
drop function if exists public.admin_payments_list(text, text, integer, integer);
drop function if exists public.admin_record_payment(uuid, text, numeric, text, text, text, text, boolean, integer);
drop function if exists public.admin_cancel_plan(uuid, text);
drop function if exists public.admin_extend_plan(uuid, integer, numeric, text, text, text, text);
drop function if exists public.admin_activate_plan(uuid, text, integer, numeric, text, text, text, text);
drop function if exists public.admin_apply_plan(uuid, text, integer, numeric, text, text, text, text, uuid, text);
drop function if exists public.admin_user_detail(uuid);
drop function if exists public.admin_users_search(text, text, integer, integer);
drop function if exists public.admin_overview();
drop function if exists public.admin_me();
drop function if exists public.claim_root();
drop function if exists public.admin_write_audit(text, text, text, jsonb);
drop function if exists public.admin_require_root();
drop function if exists public.admin_require(text);
drop function if exists public.admin_can(text);
drop function if exists public.admin_is_root();
drop function if exists public.admin_permission_catalogue();

alter table public.subscriptions
  drop column if exists source,
  drop column if exists amount,
  drop column if exists currency,
  drop column if exists method,
  drop column if exists reference,
  drop column if exists note,
  drop column if exists activated_by,
  drop column if exists payment_id;

drop table if exists public.payments;
drop table if exists public.admin_audit_log;
drop table if exists public.admin_users;
drop table if exists public.platform_settings;

commit;
