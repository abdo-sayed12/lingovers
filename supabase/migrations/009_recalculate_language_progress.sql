-- 009_recalculate_language_progress.sql
--
-- Recalculates user_languages.progress for existing rows with the formula the
-- app now uses in frontend/src/lib/progress.ts:
--
--   progress = round(100 * done_weight / total_weight)
--   weight: unit 20, story 20, podcast 15
--
-- Scope is one level: the highest level in which the learner has completed a
-- unit, never above the level stored on their row, plus every story and podcast
-- of that language. That is the level the roadmap is showing them, so a
-- finished level plus its reading and listening reads as finished, and units of
-- levels they have moved past neither inflate nor dilute the number.
--
-- Safe to run more than once.

-- 1. Preview. Run this first: every row with its old and new value and the
--    counts behind them.
with lvl(level, ord) as (
  values ('A0', 0), ('A1', 1), ('A2', 2), ('B1', 3), ('B2', 4), ('C1', 5)
),
done_units as (
  select up.user_id, up.language_code as row_language, u.level, lvl.ord
  from public.user_progress up
  join public.cefr_units u on u.id = up.content_id
  join lvl on lvl.level = u.level
  where up.content_type = 'unit' and up.status = 'completed'
),
scope as (
  select
    ul.user_id,
    ul.language_code,
    ul.level as stored_level,
    ul.progress as old_progress,
    coalesce(
      (select max(d.ord) from done_units d
        where d.user_id = ul.user_id
          and (d.row_language is null or d.row_language = ul.language_code)
          and d.ord <= (select ord from lvl where level = ul.level)),
      (select ord from lvl where level = ul.level)
    ) as scope_ord
  from public.user_languages ul
),
calc as (
  select
    s.user_id,
    s.language_code,
    s.stored_level,
    s.old_progress,
    (select lvl.level from lvl where lvl.ord = s.scope_ord) as scope_level,
    (select count(*) from public.cefr_units u join lvl on lvl.level = u.level where lvl.ord = s.scope_ord) as unit_total,
    (select count(*) from public.user_progress up join public.cefr_units u on u.id = up.content_id
       join lvl on lvl.level = u.level
       where up.user_id = s.user_id and up.content_type = 'unit' and up.status = 'completed'
         and lvl.ord = s.scope_ord
         and (up.language_code is null or up.language_code = s.language_code)) as unit_done,
    (select count(*) from public.stories st where st.language_code = s.language_code) as story_total,
    (select count(*) from public.user_progress up join public.stories st on st.id = up.content_id
       where up.user_id = s.user_id and up.content_type = 'story' and up.status = 'completed'
         and st.language_code = s.language_code
         and (up.language_code is null or up.language_code = s.language_code)) as story_done,
    (select count(*) from public.podcasts p where p.language_code = s.language_code) as podcast_total,
    (select count(*) from public.user_progress up join public.podcasts p on p.id = up.content_id
       where up.user_id = s.user_id and up.content_type = 'podcast' and up.status = 'completed'
         and p.language_code = s.language_code
         and (up.language_code is null or up.language_code = s.language_code)) as podcast_done
  from scope s
)
select
  user_id,
  language_code,
  stored_level,
  scope_level,
  old_progress,
  case
    when unit_total * 20 + story_total * 20 + podcast_total * 15 = 0 then 0
    else round(100.0 * (unit_done * 20 + story_done * 20 + podcast_done * 15)
               / (unit_total * 20 + story_total * 20 + podcast_total * 15))
  end as new_progress,
  unit_done || '/' || unit_total as units,
  story_done || '/' || story_total as stories,
  podcast_done || '/' || podcast_total as podcasts
from calc
order by user_id, language_code;

-- 2. The recalculation itself.
with lvl(level, ord) as (
  values ('A0', 0), ('A1', 1), ('A2', 2), ('B1', 3), ('B2', 4), ('C1', 5)
),
done_units as (
  select up.user_id, up.language_code as row_language, u.level, lvl.ord
  from public.user_progress up
  join public.cefr_units u on u.id = up.content_id
  join lvl on lvl.level = u.level
  where up.content_type = 'unit' and up.status = 'completed'
),
scope as (
  select
    ul.user_id,
    ul.language_code,
    coalesce(
      (select max(d.ord) from done_units d
        where d.user_id = ul.user_id
          and (d.row_language is null or d.row_language = ul.language_code)
          and d.ord <= (select ord from lvl where level = ul.level)),
      (select ord from lvl where level = ul.level)
    ) as scope_ord
  from public.user_languages ul
),
calc as (
  select
    s.user_id,
    s.language_code,
    (select count(*) from public.cefr_units u join lvl on lvl.level = u.level where lvl.ord = s.scope_ord) as unit_total,
    (select count(*) from public.user_progress up join public.cefr_units u on u.id = up.content_id
       join lvl on lvl.level = u.level
       where up.user_id = s.user_id and up.content_type = 'unit' and up.status = 'completed'
         and lvl.ord = s.scope_ord
         and (up.language_code is null or up.language_code = s.language_code)) as unit_done,
    (select count(*) from public.stories st where st.language_code = s.language_code) as story_total,
    (select count(*) from public.user_progress up join public.stories st on st.id = up.content_id
       where up.user_id = s.user_id and up.content_type = 'story' and up.status = 'completed'
         and st.language_code = s.language_code
         and (up.language_code is null or up.language_code = s.language_code)) as story_done,
    (select count(*) from public.podcasts p where p.language_code = s.language_code) as podcast_total,
    (select count(*) from public.user_progress up join public.podcasts p on p.id = up.content_id
       where up.user_id = s.user_id and up.content_type = 'podcast' and up.status = 'completed'
         and p.language_code = s.language_code
         and (up.language_code is null or up.language_code = s.language_code)) as podcast_done
  from scope s
)
update public.user_languages ul
set progress = case
      when c.unit_total * 20 + c.story_total * 20 + c.podcast_total * 15 = 0 then 0
      else round(100.0 * (c.unit_done * 20 + c.story_done * 20 + c.podcast_done * 15)
                 / (c.unit_total * 20 + c.story_total * 20 + c.podcast_total * 15))
    end
from calc c
where ul.user_id = c.user_id
  and ul.language_code = c.language_code;

-- Rollback
-- progress is derived: the app recomputes it on every completed unit, story or
-- podcast, so nothing is lost. To undo, restore user_languages.progress from a
-- backup, or re-run the previous stories+podcasts definition:
--
--   update public.user_languages ul
--   set progress = round(100.0 * (
--     (select count(*) from public.user_progress up join public.stories s on s.id = up.content_id
--       where up.user_id = ul.user_id and up.content_type = 'story' and up.status = 'completed'
--         and s.language_code = ul.language_code)
--     + (select count(*) from public.user_progress up join public.podcasts p on p.id = up.content_id
--       where up.user_id = ul.user_id and up.content_type = 'podcast' and up.status = 'completed'
--         and p.language_code = ul.language_code)
--   ) / nullif((
--     (select count(*) from public.stories s where s.language_code = ul.language_code)
--     + (select count(*) from public.podcasts p where p.language_code = ul.language_code)
--   ), 0));
