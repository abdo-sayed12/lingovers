-- ============================================================
--  LingoVerse · 005 · Per-language progress
--  Fixes: switching the active language kept the same streak,
--  XP and completed-lesson count, because progress lived only on
--  the user (profiles.streak_days / activity_log / user_progress)
--  and never carried a language.
--
--  Safe to run on production data:
--    · every statement is additive or a backfill of NULLs
--    · no row is deleted, no XP or completion is dropped
--    · the migration is idempotent (re-running it changes nothing)
--  Run it once in Supabase → SQL Editor, then deploy the frontend.
-- ============================================================

begin;

-- ---------- 1. Give every progress record a language ----------
alter table public.activity_log
  add column if not exists language_code text references public.languages(code);

alter table public.user_progress
  add column if not exists language_code text references public.languages(code);

-- Per-language counters live next to the language the learner enrolled in.
alter table public.user_languages
  add column if not exists xp_total integer not null default 0;
alter table public.user_languages
  add column if not exists streak_days integer not null default 0;
alter table public.user_languages
  add column if not exists lessons_completed integer not null default 0;
alter table public.user_languages
  add column if not exists last_practice_date date;

create index if not exists idx_activity_log_user_lang_time
  on public.activity_log (user_id, language_code, created_at desc);
create index if not exists idx_user_progress_user_lang
  on public.user_progress (user_id, language_code, content_type, status);

-- ---------- 2. Backfill: attribute history to a language ----------
-- Completed content knows its own language through the content row, so this
-- part of the backfill is exact rather than a guess.
update public.user_progress p
   set language_code = s.language_code
  from public.stories s
 where p.language_code is null
   and p.content_type = 'story'
   and p.content_id = s.id;

update public.user_progress p
   set language_code = c.language_code
  from public.podcasts c
 where p.language_code is null
   and p.content_type = 'podcast'
   and p.content_id = c.id;

update public.user_progress p
   set language_code = m.language_code
  from public.movie_clips m
 where p.language_code is null
   and p.content_type = 'clip'
   and p.content_id = m.id;

-- CEFR units are shared across languages, so they fall back to the language
-- the learner had active. Documented as a best-effort attribution, not a fact.
update public.user_progress p
   set language_code = pr.active_language
  from public.profiles pr
 where p.language_code is null
   and p.user_id = pr.id
   and pr.active_language is not null;

-- activity_log has no content reference. Old rows are attributed to the
-- learner's current active language: totals are preserved (nothing is
-- deleted) and every future row is labelled at write time.
update public.activity_log a
   set language_code = pr.active_language
  from public.profiles pr
 where a.language_code is null
   and a.user_id = pr.id
   and pr.active_language is not null;

-- ---------- 3. Rebuild the per-language counters from history ----------
update public.user_languages ul
   set xp_total = coalesce(x.total_xp, 0)
  from (
        select user_id, language_code, sum(coalesce(xp, 0)) as total_xp
          from public.activity_log
         where language_code is not null
         group by user_id, language_code
       ) x
 where x.user_id = ul.user_id
   and x.language_code = ul.language_code;

update public.user_languages ul
   set lessons_completed = coalesce(c.done, 0)
  from (
        select user_id, language_code, count(*) as done
          from public.user_progress
         where status = 'completed'
           and language_code is not null
         group by user_id, language_code
       ) c
 where c.user_id = ul.user_id
   and c.language_code = ul.language_code;

-- Consecutive-day streak per language (gaps-and-islands over distinct days).
with days as (
  select distinct user_id, language_code, (created_at at time zone 'UTC')::date as day
    from public.activity_log
   where language_code is not null
), grouped as (
  select user_id, language_code, day,
         day - (row_number() over (partition by user_id, language_code order by day))::int as run_key
    from days
), runs as (
  select user_id, language_code, max(day) as last_day, count(*) as run_length
    from grouped
   group by user_id, language_code, run_key
)
update public.user_languages ul
   set streak_days = r.run_length,
       last_practice_date = r.last_day
  from runs r
 where r.user_id = ul.user_id
   and r.language_code = ul.language_code
   and r.last_day >= (now() at time zone 'UTC')::date - 1;

-- ---------- 4. Keep new rows labelled without touching the client ----------
-- Progress rows are written by several screens; resolving the language here
-- means every writer is correct, including older deployed bundles.
create or replace function public.label_progress_language()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.language_code is not null then
    return new;
  end if;

  if new.content_type = 'story' then
    select language_code into new.language_code from public.stories where id = new.content_id;
  elsif new.content_type = 'podcast' then
    select language_code into new.language_code from public.podcasts where id = new.content_id;
  elsif new.content_type = 'clip' then
    select language_code into new.language_code from public.movie_clips where id = new.content_id;
  end if;

  if new.language_code is null then
    select active_language into new.language_code from public.profiles where id = new.user_id;
  end if;

  return new;
end;
$$;

drop trigger if exists user_progress_label_language on public.user_progress;
create trigger user_progress_label_language
  before insert or update on public.user_progress
  for each row execute function public.label_progress_language();

-- ---------- 5. One writer for XP + streak, always language-scoped ----------
-- The previous 3-argument version is replaced so a call can never be
-- ambiguous about which language it belongs to.
drop function if exists public.record_learning_activity(text, integer, text);

create or replace function public.record_learning_activity(
  p_action text,
  p_xp integer,
  p_detail text default null,
  p_language_code text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_lang text;
  v_active text;
  v_today date := (now() at time zone 'UTC')::date;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select active_language into v_active from public.profiles where id = v_user;

  v_lang := coalesce(nullif(p_language_code, ''), v_active, 'en');
  if not exists (select 1 from public.languages where code = v_lang) then
    v_lang := coalesce(v_active, 'en');
  end if;

  insert into public.activity_log (user_id, action, xp, detail, language_code)
  values (v_user, p_action, coalesce(p_xp, 0), p_detail, v_lang);

  insert into public.user_languages (user_id, language_code, xp_total, streak_days, last_practice_date, last_active_at)
  values (v_user, v_lang, coalesce(p_xp, 0), 1, v_today, now())
  on conflict (user_id, language_code) do update
     set xp_total = public.user_languages.xp_total + coalesce(p_xp, 0),
         streak_days = case
                         when public.user_languages.last_practice_date = v_today then public.user_languages.streak_days
                         when public.user_languages.last_practice_date = v_today - 1 then public.user_languages.streak_days + 1
                         else 1
                       end,
         last_practice_date = v_today,
         last_active_at = now();

  -- The badge in the header shows the strongest run across the learner's
  -- languages; each language keeps its own streak above.
  update public.profiles
     set streak_days = coalesce((select max(streak_days) from public.user_languages where user_id = v_user), 0)
   where id = v_user;
end;
$$;

grant execute on function public.record_learning_activity(text, integer, text, text) to authenticated;

commit;

-- ============================================================
--  Rollback (only if you must undo):
--    alter table public.activity_log drop column if exists language_code;
--    alter table public.user_progress drop column if exists language_code;
--    alter table public.user_languages
--      drop column if exists xp_total,
--      drop column if exists streak_days,
--      drop column if exists lessons_completed,
--      drop column if exists last_practice_date;
--  The old 3-argument record_learning_activity must then be restored from a
--  backup: the 4-argument version tolerates being called with three values.
-- ============================================================
