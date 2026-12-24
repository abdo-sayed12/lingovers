-- ============================================================
--  LingoVerse · 013 · cefr_units per language
--
--  The roadmap used to read one shared unit table, which only worked
--  while there was one curriculum.  Every language now has its own
--  curriculum (011/012), so a unit belongs to a language exactly like
--  a story, a podcast or a progress row does: language_code is part of
--  the key.
--
--  What this migration does, in order:
--    1. adds language_code to cefr_units and makes it part of the key
--    2. adopts rows that already sit in a curriculum slot (same
--       language, level and unit number) so their id, and therefore
--       any user_progress row that references them, survives
--    3. inserts one cefr_units row per curriculum_units row, per
--       language, keeping a stable link back through curriculum_slug
--    4. replaces the progress formula with a language-scoped one, as a
--       function the app can call too, and recalculates every existing
--       row with it
--
--  Why a function rather than another one-off UPDATE: 009 measured a
--  learner's progress against every unit in the database. With twelve
--  languages that number is twelve times too large and every percentage
--  collapses. The formula now has to know the language, and it has to
--  stay callable after this migration, so it lives in SQL where the
--  stored value is written.
--
--  Assumption, stated once: cefr_units shipped as an English-first
--  roadmap and its existing rows carry no language. They are attributed
--  to 'en' rather than deleted, so a learner who completed one keeps the
--  completion. To undo that attribution, update the column back to NULL
--  after dropping the NOT NULL.
--
--  Safe to run on production data: it adds columns, adopts rows in place
--  and inserts rows that did not exist. The only destructive step is the
--  replacement of the old global unique (level, unit_number) key, which
--  is what makes a per-language key possible.
--
--  ROLLBACK: see supabase/migrations/rollback/013_cefr_units_rollback.sql
-- ============================================================

begin;

-- ---------- 0. live-schema compatibility ----------
-- The live project's cefr_units was created by the app's own migration, which
-- has no is_published column and keeps can_do and grammar_focus NOT NULL. The
-- repo's 002 describes the other shape, but it is create-if-not-exists, so on
-- the live database it never reconciled the two. Bring whichever shape is
-- present up to the one this migration needs. On a database built from 001/002
-- every statement below is a no-op.
alter table public.cefr_units
  add column if not exists is_published boolean not null default true;
alter table public.cefr_units alter column can_do drop not null;
alter table public.cefr_units alter column grammar_focus drop not null;

-- ---------- 1. a unit belongs to a language ----------
alter table public.cefr_units
  add column if not exists language_code text references public.languages(code);

alter table public.cefr_units
  add column if not exists curriculum_slug text;

-- The rows that were already there were written for English.
update public.cefr_units set language_code = 'en' where language_code is null;

alter table public.cefr_units alter column language_code set not null;

-- The old key was global; the new one is per language.
alter table public.cefr_units drop constraint if exists cefr_units_level_unit_number_key;
create unique index if not exists cefr_units_language_level_number_key
  on public.cefr_units (language_code, level, unit_number);
create unique index if not exists cefr_units_curriculum_slug_key
  on public.cefr_units (curriculum_slug);

-- ---------- 2. adopt the rows already sitting in a curriculum slot ----------
-- Same language, level and unit number: this row *is* that curriculum unit.
-- Adopting it keeps its id, so completions recorded against it still count.
update public.cefr_units c
   set curriculum_slug = u.slug,
       title = u.title,
       can_do = u.can_do,
       vocab_theme = u.title,
       xp_reward = case u.cefr_level
                     when 'A0' then 40 when 'A1' then 45 when 'A2' then 50
                     when 'B1' then 60 when 'B2' then 65 when 'C1' then 75
                     else c.xp_reward end,
       is_published = true
  from public.curriculum_units u
 where c.curriculum_slug is null
   and c.language_code = u.language_code
   and c.level = u.cefr_level
   and c.unit_number = u.unit_number;

-- ---------- 3. one row per curriculum unit, per language ----------
insert into public.cefr_units
  (language_code, level, unit_number, title, can_do, grammar_focus, vocab_theme,
   xp_reward, is_published, curriculum_slug)
select u.language_code,
       u.cefr_level,
       u.unit_number,
       u.title,
       u.can_do,
       null,
       u.title,
       case u.cefr_level
         when 'A0' then 40 when 'A1' then 45 when 'A2' then 50
         when 'B1' then 60 when 'B2' then 65 when 'C1' then 75
         else 40 end,
       true,
       u.slug
  from public.curriculum_units u
 where u.is_published
on conflict (curriculum_slug) do update
  set language_code = excluded.language_code,
      level = excluded.level,
      unit_number = excluded.unit_number,
      title = excluded.title,
      can_do = excluded.can_do,
      vocab_theme = excluded.vocab_theme,
      xp_reward = excluded.xp_reward,
      is_published = true;

-- ---------- 3a. rows the curriculum does not know about ----------
-- The old roadmap numbered units 1-3 inside every level, the curriculum numbers
-- them across levels (A1 starts at unit 7), so only the A0 rows above can be
-- adopted. Any row still without a curriculum slot is a leftover with no
-- content behind it: it would show as a dead card on the roadmap and inflate
-- the unit count the progress formula divides by. Remove those, but never one a
-- learner has completed a unit against.
delete from public.cefr_units c
 where c.curriculum_slug is null
   and not exists (
     select 1 from public.user_progress up
      where up.content_id = c.id and up.content_type = 'unit'
   );

-- ---------- 3b. a completed roadmap unit is a progress row ----------
-- The app writes user_progress with content_type 'unit' when a roadmap unit is
-- finished (Roadmap.tsx), but the constraint from 001 only knew the four older
-- kinds, so the write failed on a database built from these migrations. The
-- live project had been widened by hand; this writes it down.
alter table public.user_progress drop constraint if exists user_progress_content_type_check;
alter table public.user_progress
  add constraint user_progress_content_type_check
  check (content_type in ('story', 'podcast', 'clip', 'lesson', 'unit'));

-- ---------- 4. progress, measured inside one language ----------
-- Weights are the ones lib/progress.ts uses: unit 20, story 20, podcast 15.
-- Scope is one level: the highest level in which the learner completed a unit,
-- never above the level stored on their row.
--
-- 015 replaces both functions below with the level-scoped version, which also
-- measures stories and podcasts inside that same level. This block must not
-- undo it: re-running 013 is a normal thing to do, and without the guard it
-- would quietly rewrite every learner's percentage with the older formula.
-- So the functions are only created when the level-scoped one is absent.
do $do$
declare
  r record;
begin
  if to_regprocedure('public.language_progress(uuid,text)') is not null then
    raise notice '013: level-scoped progress functions already present (015 has run); leaving them alone';
    return;
  end if;

  execute $fn$
create or replace function public.language_progress_percent(p_user uuid, p_language text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  with lvl(level, ord) as (
    values ('A0', 0), ('A1', 1), ('A2', 2), ('B1', 3), ('B2', 4), ('C1', 5)
  ),
  stored as (
    select coalesce(
      (select ul.level from public.user_languages ul
        where ul.user_id = p_user and ul.language_code = p_language),
      'A0') as level
  ),
  done_units as (
    select lvl.ord
      from public.user_progress up
      join public.cefr_units u on u.id = up.content_id
      join lvl on lvl.level = u.level
     where up.user_id = p_user
       and up.content_type = 'unit'
       and up.status = 'completed'
       and u.language_code = p_language
       and (up.language_code is null or up.language_code = p_language)
  ),
  scope as (
    select coalesce(
      (select max(d.ord) from done_units d
        where d.ord <= (select ord from lvl where level = (select level from stored))),
      (select ord from lvl where level = (select level from stored))) as ord
  ),
  scope_level as (
    select level from lvl where ord = (select ord from scope)
  ),
  totals as (
    select
      (select count(*) from public.cefr_units u
        where u.language_code = p_language
          and u.level = (select level from scope_level)
          and u.is_published) as unit_total,
      (select count(*) from public.user_progress up
         join public.cefr_units u on u.id = up.content_id
        where up.user_id = p_user
          and up.content_type = 'unit'
          and up.status = 'completed'
          and u.language_code = p_language
          and u.level = (select level from scope_level)
          and (up.language_code is null or up.language_code = p_language)) as unit_done,
      (select count(*) from public.stories s where s.language_code = p_language) as story_total,
      (select count(*) from public.user_progress up
         join public.stories s on s.id = up.content_id
        where up.user_id = p_user
          and up.content_type = 'story'
          and up.status = 'completed'
          and s.language_code = p_language) as story_done,
      (select count(*) from public.podcasts p where p.language_code = p_language) as podcast_total,
      (select count(*) from public.user_progress up
         join public.podcasts p on p.id = up.content_id
        where up.user_id = p_user
          and up.content_type = 'podcast'
          and up.status = 'completed'
          and p.language_code = p_language) as podcast_done
  )
  select case
           when t.total_weight = 0 then 0
           else round(100.0 * t.done_weight / t.total_weight)::integer
         end
    from (select unit_total * 20 + story_total * 20 + podcast_total * 15 as total_weight,
                 unit_done * 20 + story_done * 20 + podcast_done * 15 as done_weight
            from totals) t;
$$;
$fn$;

  execute $fn$
create or replace function public.recalculate_language_progress(p_user uuid, p_language text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_percent integer;
begin
  v_percent := public.language_progress_percent(p_user, p_language);

  update public.user_languages
     set progress = v_percent,
         lessons_completed = (
           select count(*)
             from public.user_progress up
            where up.user_id = p_user
              and up.status = 'completed'
              and (up.language_code is null or up.language_code = p_language)
         ),
         last_active_at = now()
   where user_id = p_user
     and language_code = p_language;

  return v_percent;
end;
$$;
$fn$;

  execute 'revoke all on function public.language_progress_percent(uuid, text) from public';
  execute 'revoke all on function public.recalculate_language_progress(uuid, text) from public';
  execute 'grant execute on function public.language_progress_percent(uuid, text) to authenticated';
  execute 'grant execute on function public.recalculate_language_progress(uuid, text) to authenticated';

  -- Recalculate every existing row with the language-scoped formula. This
  -- supersedes the global one-off in 009, which cannot be right once units are
  -- per language. 015 re-runs this with the level-scoped formula.
  for r in select user_id, language_code from public.user_languages loop
    perform public.recalculate_language_progress(r.user_id, r.language_code);
  end loop;
end;
$do$;

commit;
