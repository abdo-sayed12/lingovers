-- ============================================================
--  024 · Proof that the panel is separated and audited
--
--  Run against a throwaway database that has every migration applied:
--    ./scripts/db-check.sh
--
--  What is proven here:
--    · the root owner is one account, and only the configured email can
--      claim it
--    · an admin sees only what his permissions allow
--    · a root-only action fails for an admin even when he holds the
--      admins.manage permission
--    · activating a plan by hand sets the plan, the expiry, the payment row
--      and the subscription row, and writes an audit entry
--    · cancelling drops the learner back to Spark
--    · the audit log cannot be edited or deleted
-- ============================================================

create schema if not exists tests;
grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

-- The test owner's address stands in for the real one.
update public.platform_settings set value = 'owner@test.local' where key = 'root_email';

-- ------------------------------------------------------------
-- Only the configured address can claim the root owner
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare
  v jsonb;
begin
  v := public.claim_root();
  perform tests.expect((v->>'ok')::boolean is false, 'a different email cannot claim root');
  perform tests.expect((v->>'reason') = 'not_root_email', 'the refusal names the reason');
end $$;

reset role;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

do $$
declare
  v jsonb;
begin
  v := public.claim_root();
  perform tests.expect((v->>'ok')::boolean, 'the configured owner claims root');
  perform tests.expect((v->>'role') = 'root', 'and gets the root role');
end $$;

reset role;
commit;

-- A second claim must not create a second root.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare
  v jsonb;
begin
  v := public.claim_root();
  perform tests.expect((v->>'ok')::boolean is false, 'root cannot be claimed twice');
  perform tests.expect((v->>'reason') = 'root_exists', 'the refusal says root exists');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- The root owner runs the panel
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

do $$
declare
  v jsonb;
begin
  v := public.admin_me();
  perform tests.expect((v->>'is_admin')::boolean, 'the owner is an admin');
  perform tests.expect((v->>'is_root')::boolean, 'and is root');
  perform tests.expect(jsonb_array_length(v->'catalogue') = 7, 'the permission catalogue has seven entries');

  -- He creates one admin with two permissions.
  v := public.admin_create_admin('admin@test.local', array['users.read', 'subscriptions.manage']);
  perform tests.expect((v->>'ok')::boolean, 'the owner creates an admin');

  v := public.admin_list_admins();
  perform tests.expect(jsonb_array_length(v) = 2, 'two admin rows exist, got ' || jsonb_array_length(v));

  -- Activating a plan by hand.
  v := public.admin_activate_plan(
        '11111111-1111-1111-1111-111111111111', 'flow', 30, 120, 'EGP', 'instapay', 'REF-1234', 'first month');
  perform tests.expect((v->>'ok')::boolean, 'the owner activates flow');
  perform tests.expect((v->>'plan') = 'flow', 'the plan is flow');
  perform tests.expect((v->>'plan_expires_at') is not null, 'flow has an expiry');
  perform tests.expect((public.admin_user_detail('11111111-1111-1111-1111-111111111111')->>'effective_plan') = 'flow',
                       'the learner now reads as flow');

  -- Recording the money and switching the plan on in one action.
  v := public.admin_record_payment(
        '22222222-2222-2222-2222-222222222222', 'fluent', 250, 'EGP', 'vodafone_cash', 'VF-998877', 'paid in full', true, 30);
  perform tests.expect((v->>'ok')::boolean, 'a payment can be recorded and activated');
  perform tests.expect((public.admin_user_detail('22222222-2222-2222-2222-222222222222')->>'effective_plan') = 'fluent',
                       'the second learner now reads as fluent');

  perform tests.expect(
    ((public.admin_payments_list(null, 'confirmed', 50, 0)->>'total')::integer) = 1,
    'the payment is stored as confirmed');
  perform tests.expect(
    (public.admin_user_detail('22222222-2222-2222-2222-222222222222')->'subscription'->>'status') = 'active',
    'an active subscription is stored');

  -- Cancelling drops the learner back to Spark.
  v := public.admin_cancel_plan('22222222-2222-2222-2222-222222222222', 'refunded');
  perform tests.expect((v->>'plan') = 'spark', 'cancel returns the learner to spark');
  perform tests.expect((public.admin_user_detail('22222222-2222-2222-2222-222222222222')->>'effective_plan') = 'spark',
                       'and the effective plan is spark');

  -- The overview answers with real numbers.
  v := public.admin_overview();
  perform tests.expect((v->>'users_total')::integer >= 5, 'the overview counts the users');
  perform tests.expect(jsonb_array_length(v->'revenue_month') >= 1, 'the overview reports revenue by currency');
  perform tests.expect(jsonb_array_length(v->'plans') = 4, 'the overview lists the four plans');

  -- The audit log holds every one of those actions.
  v := public.admin_audit_list(null, null, 100, 0);
  perform tests.expect((v->>'total')::integer >= 6, 'the audit log recorded the actions, got ' || (v->>'total'));
  perform tests.expect(
    (select count(*) from jsonb_array_elements(public.admin_audit_list(null, 'subscription.activated', 100, 0)->'rows') e) >= 2,
    'activations are audited');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- An admin sees only what he was given
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare
  v jsonb;
begin
  v := public.admin_me();
  perform tests.expect((v->>'is_admin')::boolean, 'the admin is an admin');
  perform tests.expect((v->>'is_root')::boolean is false, 'and is not root');

  -- users.read was granted: the list works.
  v := public.admin_users_search('spark@test.local', null, 10, 0);
  perform tests.expect((v->>'total')::integer = 1, 'the admin can search the users he is allowed to see');

  -- overview.read was not granted.
  perform tests.expect_refusal('select public.admin_overview()', 'ADMIN_FORBIDDEN');

  -- audit.read was not granted.
  perform tests.expect_refusal('select public.admin_audit_list(null, null, 10, 0)', 'ADMIN_FORBIDDEN');

  -- He has subscriptions.manage, so activation is his to do.
  v := public.admin_activate_plan('33333333-3333-3333-3333-333333333333', 'fluent', 30, 0, 'EGP', 'other', null, 'admin grant');
  perform tests.expect((v->>'ok')::boolean, 'the admin can activate a plan he is allowed to manage');

  -- admins.manage was not granted at all.
  perform tests.expect_refusal(
    $q$select public.admin_create_admin('admin@test.local', array['users.read'])$q$,
    'ADMIN_FORBIDDEN');

  -- And the tables themselves are closed to the browser.
  perform tests.expect_refusal('select * from public.admin_users', 'permission denied');
  perform tests.expect_refusal('select * from public.admin_audit_log', 'permission denied');
  perform tests.expect_refusal('update public.payments set amount = 0', 'permission denied');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- Even with admins.manage, only root passes the root-only gate
-- ------------------------------------------------------------
begin;
update public.admin_users
   set permissions = array['users.read', 'subscriptions.manage', 'admins.manage']
 where user_id = '44444444-4444-4444-4444-444444444444';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
begin
  perform tests.expect(public.admin_can('admins.manage'), 'the admin now holds admins.manage');
  perform tests.expect(public.admin_is_root() is false, 'but he is still not root');

  perform tests.expect_refusal(
    $q$select public.admin_create_admin('owner@test.local', array['users.read'])$q$,
    'ADMIN_ROOT_ONLY');

  perform tests.expect_refusal(
    $q$select public.admin_revoke_admin('55555555-5555-5555-5555-555555555555')$q$,
    'ADMIN_ROOT_ONLY');

  perform tests.expect_refusal(
    $q$select public.admin_update_admin('55555555-5555-5555-5555-555555555555', array['users.read'], true)$q$,
    'ADMIN_ROOT_ONLY');

  -- The root account cannot be switched off through the panel either.
  perform tests.expect_refusal(
    $q$select public.admin_update_admin('55555555-5555-5555-5555-555555555555', array['users.read'], false)$q$,
    'ADMIN_ROOT_ONLY');
end $$;

reset role;
commit;

-- The root owner is still the only one who can revoke an admin.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

do $$
declare
  v jsonb;
begin
  v := public.admin_revoke_admin('44444444-4444-4444-4444-444444444444', 'no longer needed');
  perform tests.expect((v->>'ok')::boolean, 'the root owner revokes the admin');

  v := public.admin_list_admins();
  perform tests.expect(
    (select (e->>'is_active')::boolean from jsonb_array_elements(v) e
      where e->>'user_id' = '44444444-4444-4444-4444-444444444444') is false,
    'the revoked admin is inactive');
  perform tests.expect(
    (select (e->>'is_active')::boolean from jsonb_array_elements(v) e
      where e->>'user_id' = '55555555-5555-5555-5555-555555555555') is true,
    'the root owner is still active');
end $$;

reset role;
commit;

-- A revoked admin loses everything at once.
begin;
set local role authenticated;
set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';

do $$
declare
  v jsonb;
begin
  v := public.admin_me();
  perform tests.expect((v->>'is_admin')::boolean is false, 'a revoked admin is no longer an admin');
  perform tests.expect_refusal('select public.admin_users_search(null, null, 10, 0)', 'ADMIN_FORBIDDEN');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- A learner who is not an admin gets nothing
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v jsonb;
begin
  v := public.admin_me();
  perform tests.expect((v->>'is_admin')::boolean is false, 'a learner is not an admin');

  perform tests.expect_refusal('select public.admin_users_search(null, null, 10, 0)', 'ADMIN_FORBIDDEN');
  perform tests.expect_refusal('select public.admin_overview()', 'ADMIN_FORBIDDEN');
  perform tests.expect_refusal(
    $q$select public.admin_activate_plan('11111111-1111-1111-1111-111111111111', 'guardian', 365, 0, 'EGP', 'other', null, null)$q$,
    'ADMIN_FORBIDDEN');

  -- He cannot make himself root either.
  v := public.claim_root();
  perform tests.expect((v->>'ok')::boolean is false, 'a learner cannot claim root');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- The audit log is append-only
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '55555555-5555-5555-5555-555555555555';

do $$
begin
  perform tests.expect_refusal('delete from public.admin_audit_log', 'permission denied');
  perform tests.expect_refusal($q$update public.admin_audit_log set action = 'nothing'$q$, 'permission denied');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- The learner's own payment request lands in the panel as pending
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v jsonb;
begin
  v := public.submit_payment_request('fluent', 'yearly', 'vodafone_cash', '01000000000', 175, 'EGP');
  perform tests.expect((v->>'ok')::boolean, 'a learner files a transfer request');
  perform tests.expect((v->>'status') = 'pending', 'it is pending, never auto-activated');
  perform tests.expect(public.my_plan() <> 'fluent', 'filing a request does not switch the plan on');

  perform tests.expect_refusal(
    $q$select public.submit_payment_request('fluent', 'yearly', 'vodafone_cash', '12', 175, 'EGP')$q$,
    'REFERENCE_REQUIRED');
end $$;

reset role;
commit;

select 'admin: all assertions passed' as result;
