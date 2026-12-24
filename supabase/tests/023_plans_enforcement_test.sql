-- ============================================================
--  023 · Proof that the plans are enforced
--
--  Run against a throwaway database that has every migration applied:
--    ./scripts/db-check.sh
--
--  The tests run as the `authenticated` role with a real JWT subject, so
--  they exercise exactly what a browser or a hand-made API call would hit:
--  row-level security, the triggers and the quota function.
-- ============================================================

create schema if not exists tests;

create or replace function tests.expect(p_condition boolean, p_message text)
returns void language plpgsql as $$
begin
  if p_condition is not true then
    raise exception 'ASSERTION FAILED: %', p_message;
  end if;
end;
$$;

create or replace function tests.expect_refusal(p_sql text, p_code text)
returns void language plpgsql as $$
declare
  v_raised boolean := false;
begin
  begin
    execute p_sql;
  exception when others then
    v_raised := true;
    if position(p_code in sqlerrm) = 0 then
      raise exception 'ASSERTION FAILED: expected % but got %', p_code, sqlerrm;
    end if;
  end;

  if not v_raised then
    raise exception 'ASSERTION FAILED: expected % but the statement succeeded', p_code;
  end if;
end;
$$;

grant usage on schema tests to authenticated, anon;
grant execute on all functions in schema tests to authenticated, anon;

-- ------------------------------------------------------------
-- Fixtures: five learners and some content at four CEFR levels
-- ------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'spark@test.local',  '{"name":"Spark Learner"}'),
  ('22222222-2222-2222-2222-222222222222', 'flow@test.local',   '{"name":"Flow Learner"}'),
  ('33333333-3333-3333-3333-333333333333', 'fluent@test.local', '{"name":"Fluent Learner"}'),
  ('44444444-4444-4444-4444-444444444444', 'admin@test.local',  '{"name":"Admin One"}'),
  ('55555555-5555-5555-5555-555555555555', 'owner@test.local',  '{"name":"The Owner"}')
on conflict (id) do nothing;

update public.profiles set plan = 'flow'   where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set plan = 'fluent' where id = '33333333-3333-3333-3333-333333333333';

insert into public.stories (title, language_code, level, is_published, content) values
  ('A0 story', 'en', 'A0', true, '[]'::jsonb),
  ('A1 story', 'en', 'A1', true, '[]'::jsonb),
  ('A2 story', 'en', 'A2', true, '[]'::jsonb),
  ('B1 story', 'en', 'B1', true, '[]'::jsonb),
  ('B2 story', 'en', 'B2', true, '[]'::jsonb),
  ('C1 story', 'en', 'C1', true, '[]'::jsonb);

-- ------------------------------------------------------------
-- Spark: 0 AI calls, 2 languages, 50 words, no certificate, A0–A1 content
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v jsonb;
  v_visible integer;
begin
  perform tests.expect(public.my_plan() = 'spark', 'a new learner starts on spark');

  -- The very first AI request is refused, because Spark includes none.
  v := public.consume_quota('ai_request');
  perform tests.expect((v->>'allowed')::boolean is false, 'spark: first AI request refused');
  perform tests.expect((v->>'limit')::integer = 0, 'spark: AI limit is 0');
  perform tests.expect((v->>'reason') = 'limit_reached', 'spark: reason is limit_reached');

  -- Two languages open, the third is refused by the trigger.
  insert into public.user_languages (user_id, language_code) values
    ('11111111-1111-1111-1111-111111111111', 'en'),
    ('11111111-1111-1111-1111-111111111111', 'de');

  -- Re-selecting an existing language must keep working.
  insert into public.user_languages (user_id, language_code) values
    ('11111111-1111-1111-1111-111111111111', 'en')
  on conflict (user_id, language_code) do update set is_active = true;

  perform tests.expect_refusal(
    $q$insert into public.user_languages (user_id, language_code)
       values ('11111111-1111-1111-1111-111111111111', 'ja')$q$,
    'PLAN_LANGUAGE_LIMIT');

  -- 50 saved words, the 51st is refused.
  insert into public.vocabulary (user_id, word, language_code)
  select '11111111-1111-1111-1111-111111111111', 'word' || g, 'en' from generate_series(1, 50) g;

  perform tests.expect_refusal(
    $q$insert into public.vocabulary (user_id, word, language_code)
       values ('11111111-1111-1111-1111-111111111111', 'word51', 'en')$q$,
    'PLAN_VOCAB_LIMIT');

  -- Content access: A0 and A1 only.
  select count(*) into v_visible from public.stories;
  perform tests.expect(v_visible = 2, 'spark sees exactly the A0 and A1 stories, got ' || v_visible);
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- Flow: 20 AI calls a month, 12 languages, B1 content, still no certificate
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

do $$
declare
  v jsonb;
  v_i integer;
  v_visible integer;
begin
  perform tests.expect(public.my_plan() = 'flow', 'flow learner is on flow');

  -- The 20th request succeeds, the 21st is refused, and the refusal says so.
  for v_i in 1..20 loop
    v := public.consume_quota('ai_request');
    perform tests.expect((v->>'allowed')::boolean, 'flow: request ' || v_i || ' of 20 must succeed');
  end loop;

  v := public.consume_quota('ai_request');
  perform tests.expect((v->>'allowed')::boolean is false, 'flow: the 21st AI request is refused');
  perform tests.expect((v->>'used')::integer = 20, 'flow: used stays at 20, got ' || (v->>'used'));
  perform tests.expect((v->>'limit')::integer = 20, 'flow: limit is 20');
  perform tests.expect((v->>'resets_at') is not null, 'flow: the refusal says when it resets');
  perform tests.expect((v->>'reason') = 'limit_reached', 'flow: reason is limit_reached');

  -- The counter is per learner, not shared.
  perform tests.expect(public.quota_status('ai_request')->>'used' = '20', 'flow: status reports 20 used');

  -- Twelve languages, the thirteenth refused.
  insert into public.user_languages (user_id, language_code)
  select '22222222-2222-2222-2222-222222222222', code
    from public.languages order by code limit 12;

  perform tests.expect_refusal(
    $q$insert into public.user_languages (user_id, language_code)
       values ('22222222-2222-2222-2222-222222222222', 'xx')$q$,
    'PLAN_LANGUAGE_LIMIT');

  -- Flow reads up to B1.
  select count(*) into v_visible from public.stories;
  perform tests.expect(v_visible = 4, 'flow sees A0–B1, got ' || v_visible);

end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- Fluent: unlimited AI, every level, certificate allowed
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';

do $$
declare
  v jsonb;
  v_i integer;
  v_visible integer;
begin
  perform tests.expect(public.my_plan() = 'fluent', 'fluent learner is on fluent');

  for v_i in 1..60 loop
    v := public.consume_quota('ai_request');
    perform tests.expect((v->>'allowed')::boolean, 'fluent: request ' || v_i || ' allowed');
  end loop;
  perform tests.expect((v->>'limit') is null, 'fluent: limit is unlimited (null)');

  select count(*) into v_visible from public.stories;
  perform tests.expect(v_visible = 6, 'fluent sees every level, got ' || v_visible);

end $$;

reset role;
commit;


-- ------------------------------------------------------------
-- Certificates are issued by the API with the service role, never by the
-- browser, so the entitlement trigger is exercised the same way: as the
-- service role, for a named learner.
-- ------------------------------------------------------------
begin;
do $$
begin
  perform tests.expect_refusal(
    $q$insert into public.certificates (user_id, language_code, level, holder_name, certificate_id, signature)
       values ('11111111-1111-1111-1111-111111111111', 'en', 'A1', 'Spark Learner', 'CERT-SPARK-1', 'sig')$q$,
    'PLAN_CERTIFICATE_REQUIRED');

  -- Flow earns a completion certificate, but not the publicly verifiable one.
  insert into public.certificates (user_id, language_code, level, holder_name, certificate_id, signature, verification_code)
  values ('22222222-2222-2222-2222-222222222222', 'en', 'B1', 'Flow Learner', 'CERT-FLOW-1', 'sig', 'VC-FLOW-1');

  perform tests.expect(
    (select verification_tier from public.certificates where certificate_id = 'CERT-FLOW-1') = 'downloadable',
    'flow: the certificate is stamped downloadable');
  perform tests.expect(
    (select is_public from public.certificates where certificate_id = 'CERT-FLOW-1') is false,
    'flow: a downloadable certificate is not published');

  -- Fluent is allowed one, and the trigger lets it through.
  insert into public.certificates (user_id, language_code, level, holder_name, certificate_id, signature, verification_code)
  values ('33333333-3333-3333-3333-333333333333', 'en', 'C1', 'Fluent Learner', 'CERT-FLUENT-1', 'sig', 'VC-FLUENT-1');

  perform tests.expect(
    (select count(*) from public.certificates where user_id = '33333333-3333-3333-3333-333333333333') = 1,
    'fluent: the certificate is stored');
  perform tests.expect(
    (select verification_tier from public.certificates where user_id = '33333333-3333-3333-3333-333333333333') = 'verifiable',
    'fluent: the certificate is stamped verifiable');
end $$;
commit;

-- ------------------------------------------------------------
-- Expiry: a paid period that ends drops the learner back to Spark
-- ------------------------------------------------------------
begin;
update public.profiles
   set plan = 'flow', plan_expires_at = now() - interval '1 minute'
 where id = '22222222-2222-2222-2222-222222222222';

set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

do $$
declare
  v jsonb;
begin
  perform tests.expect(public.my_plan() = 'spark', 'an expired flow plan reads as spark');
  v := public.consume_quota('ai_request');
  perform tests.expect((v->>'allowed')::boolean is false, 'expired plan: AI refused');
  perform tests.expect((v->>'limit')::integer = 0, 'expired plan: limit is the spark limit');
end $$;

reset role;

-- The stored row is corrected too, so the panel and the app agree.
do $$
declare
  v_plan text;
begin
  perform public.expire_plans();
  select plan into v_plan from public.profiles where id = '22222222-2222-2222-2222-222222222222';
  perform tests.expect(v_plan = 'spark', 'expire_plans flips the stored plan to spark');
end $$;
commit;

-- ------------------------------------------------------------
-- Visitors who are not signed in still see published content
-- ------------------------------------------------------------
begin;
set local role anon;
do $$
declare
  v_visible integer;
begin
  select count(*) into v_visible from public.stories;
  perform tests.expect(v_visible = 6, 'a visitor sees every published story, got ' || v_visible);
end $$;
reset role;
commit;

-- ------------------------------------------------------------
-- The quota function cannot be used to spend someone else's allowance
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v_own integer;
begin
  -- consume_quota always works on auth.uid(); there is no parameter to pass
  -- another learner's id, which is the point.
  perform public.consume_quota('audio_seconds', 60);
  select used into v_own from public.usage_counters
   where user_id = '11111111-1111-1111-1111-111111111111' and feature = 'audio_seconds';
  perform tests.expect(v_own = 60, 'audio seconds are charged to the caller');

  -- A learner cannot read another learner's counters.
  perform tests.expect(
    (select count(*) from public.usage_counters where user_id = '22222222-2222-2222-2222-222222222222') = 0,
    'counters are private to their owner');
end $$;

reset role;
commit;

-- ------------------------------------------------------------
-- The daily audio cap: 300 seconds on Spark, then refused
-- ------------------------------------------------------------
begin;
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare
  v jsonb;
begin
  v := public.consume_quota('audio_seconds', 120);
  perform tests.expect((v->>'allowed')::boolean, 'spark: 60+120 seconds of audio allowed');

  v := public.consume_quota('audio_seconds', 120);
  perform tests.expect((v->>'allowed')::boolean, 'spark: 300 seconds reached exactly');

  v := public.consume_quota('audio_seconds', 1);
  perform tests.expect((v->>'allowed')::boolean is false, 'spark: the next second is refused');
  perform tests.expect((v->>'limit')::integer = 300, 'spark: audio limit is 300 seconds a day');
  perform tests.expect((v->>'period') = 'day', 'spark: audio resets daily');
end $$;

reset role;
commit;

select 'plans: all assertions passed' as result;
