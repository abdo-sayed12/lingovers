-- 009_recalculate_language_progress.sql
--
-- Recalculates user_languages.progress for every existing (user, language) row
-- with the weighted formula the app now uses in frontend/src/lib/progress.ts:
--
--   progress = round(100 * done_weight / total_weight)
--
--   weight(unit)    = cefr_units.xp_reward, or 20 when it is null/0
--   weight(story)   = 20
--   weight(podcast) = 15
--
-- Only units at or below the learner's current level (user_languages.level)
-- count, in both the numerator and the denominator, exactly like the app.
-- Stories and podcasts count for the language they belong to.
--
-- Safe to run more than once: it only writes the value the formula produces.

-- 1. Preview: what the recalculation would change. Run this first.
with lvl(level, ord) as (
  values ('A0', 0), ('A1', 1), ('A2', 2), ('B1', 3), ('B2', 4), ('C1', 5)
),
unit_w as (
  select u.id, u.level, coalesce(nullif(u.xp_reward, 0), 20) as w
  from public.cefr_units u
),
calc as (
  select
    ul.user_id,
    ul.language_code,
    ul.level,
    ul.progress as old_progress,
    (
      select coalesce(sum(uw.w), 0)
      from unit_w uw join lvl on lvl.level = uw.level
      where lvl.ord <= (select ord from lvl where level = ul.level)
    ) as unit_total_weight,
    (
      select coalesce(sum(uw.w), 0)
      from public.user_progress up join unit_w uw on uw.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'unit'
        and up.status = 'completed'
        and (up.language_code is null or up.language_code = ul.language_code)
        and (select ord from lvl where level = uw.level) <= (select ord from lvl where level = ul.level)
    ) as unit_done_weight,
    (select count(*) from public.stories s where s.language_code = ul.language_code) as story_total,
    (
      select count(*)
      from public.user_progress up join public.stories s on s.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'story'
        and up.status = 'completed'
        and s.language_code = ul.language_code
        and (up.language_code is null or up.language_code = ul.language_code)
    ) as story_done,
    (select count(*) from public.podcasts p where p.language_code = ul.language_code) as podcast_total,
    (
      select count(*)
      from public.user_progress up join public.podcasts p on p.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'podcast'
        and up.status = 'completed'
        and p.language_code = ul.language_code
        and (up.language_code is null or up.language_code = ul.language_code)
    ) as podcast_done
  from public.user_languages ul
)
select
  user_id,
  language_code,
  level,
  old_progress,
  case
    when unit_total_weight + story_total * 20 + podcast_total * 15 = 0 then 0
    else round(
      100.0 * (unit_done_weight + story_done * 20 + podcast_done * 15)
      / (unit_total_weight + story_total * 20 + podcast_total * 15)
    )
  end as new_progress,
  unit_total_weight,
  unit_done_weight,
  story_done || '/' || story_total as stories,
  podcast_done || '/' || podcast_total as podcasts
from calc
order by user_id, language_code;

-- 2. The recalculation itself.
with lvl(level, ord) as (
  values ('A0', 0), ('A1', 1), ('A2', 2), ('B1', 3), ('B2', 4), ('C1', 5)
),
unit_w as (
  select u.id, u.level, coalesce(nullif(u.xp_reward, 0), 20) as w
  from public.cefr_units u
),
calc as (
  select
    ul.user_id,
    ul.language_code,
    (
      select coalesce(sum(uw.w), 0)
      from unit_w uw join lvl on lvl.level = uw.level
      where lvl.ord <= (select ord from lvl where level = ul.level)
    ) as unit_total_weight,
    (
      select coalesce(sum(uw.w), 0)
      from public.user_progress up join unit_w uw on uw.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'unit'
        and up.status = 'completed'
        and (up.language_code is null or up.language_code = ul.language_code)
        and (select ord from lvl where level = uw.level) <= (select ord from lvl where level = ul.level)
    ) as unit_done_weight,
    (select count(*) from public.stories s where s.language_code = ul.language_code) as story_total,
    (
      select count(*)
      from public.user_progress up join public.stories s on s.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'story'
        and up.status = 'completed'
        and s.language_code = ul.language_code
        and (up.language_code is null or up.language_code = ul.language_code)
    ) as story_done,
    (select count(*) from public.podcasts p where p.language_code = ul.language_code) as podcast_total,
    (
      select count(*)
      from public.user_progress up join public.podcasts p on p.id = up.content_id
      where up.user_id = ul.user_id
        and up.content_type = 'podcast'
        and up.status = 'completed'
        and p.language_code = ul.language_code
        and (up.language_code is null or up.language_code = ul.language_code)
    ) as podcast_done
  from public.user_languages ul
)
update public.user_languages ul
set progress = case
      when c.unit_total_weight + c.story_total * 20 + c.podcast_total * 15 = 0 then 0
      else round(
        100.0 * (c.unit_done_weight + c.story_done * 20 + c.podcast_done * 15)
        / (c.unit_total_weight + c.story_total * 20 + c.podcast_total * 15)
      )
    end
from calc c
where ul.user_id = c.user_id
  and ul.language_code = c.language_code;

-- Rollback
-- This migration does not change schema and loses no history: progress is a
-- derived value that the app recomputes on every completed unit, story or
-- podcast. To undo it, restore user_languages.progress from a backup, or
-- re-run the previous definition (stories + podcasts only):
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
