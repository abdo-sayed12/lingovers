-- ============================================================
--  LingoVerse · 022 · Every level carries its own progress
--
--  015 measured one level at a time but chose that level as "the highest
--  level in which the learner completed a unit".  That number moves in the
--  wrong direction: a learner at A1 with A0 work done reads his A0
--  percentage, and the moment one A1 unit lands the scope jumps to A1, the
--  denominator grows, and the same learner's percentage falls - and his A0
--  certificate, which was close, becomes unreachable because A0 is no longer
--  measured at all.
--
--  This migration gives every level its own percentage, always measured
--  inside that level:
--
--    percent(A0) = that level's completed units/stories/podcasts over that
--                  level's own curriculum, weights 20 / 20 / 15
--
--  Nothing a learner does at one level can move another level's number, a
--  level that reaches 80% keeps its number forever, and the headline number
--  for the language is the level the learner is actually working through:
--  the lowest level not yet at the certificate threshold, never above the
--  level stored on their row.
--
--  The 80% threshold is untouched.
-- ============================================================

begin;

-- ---------- one level, measured on its own ----------
create or replace function public.level_progress(p_user uuid, p_language text, p_level text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with counts as (
    select
      (select count(*) from public.cefr_units u
        where u.language_code = p_language and u.level = p_level and u.is_published) as unit_total,
      (select count(*) from public.user_progress up
         join public.cefr_units u on u.id = up.content_id
        where up.user_id = p_user and up.content_type = 'unit' and up.status = 'completed'
          and u.language_code = p_language and u.level = p_level
          and (up.language_code is null or up.language_code = p_language)) as unit_done,
      (select count(*) from public.stories s
        where s.language_code = p_language and s.level = p_level and s.is_published) as story_total,
      (select count(*) from public.user_progress up
         join public.stories s on s.id = up.content_id
        where up.user_id = p_user and up.content_type = 'story' and up.status = 'completed'
          and s.language_code = p_language and s.level = p_level) as story_done,
      (select count(*) from public.podcasts p
        where p.language_code = p_language and p.level = p_level and p.is_published) as podcast_total,
      (select count(*) from public.user_progress up
         join public.podcasts p on p.id = up.content_id
        where up.user_id = p_user and up.content_type = 'podcast' and up.status = 'completed'
          and p.language_code = p_language and p.level = p_level) as podcast_done
  ),
  weighted as (
    select unit_total, unit_done, story_total, story_done, podcast_total, podcast_done,
           unit_total * 20 + story_total * 20 + podcast_total * 15 as total_weight,
           unit_done * 20 + story_done * 20 + podcast_done * 15 as done_weight
      from counts
  )
  select jsonb_build_object(
    'level', p_level,
    'percent', case when total_weight = 0 then 0
                    else round(100.0 * done_weight / total_weight)::integer end,
    'completed_items', unit_done + story_done + podcast_done,
    'total_items', unit_total + story_total + podcast_total,
    'done_weight', done_weight,
    'total_weight', total_weight,
    'units', jsonb_build_object('done', unit_done, 'total', unit_total),
    'stories', jsonb_build_object('done', story_done, 'total', story_total),
    'podcasts', jsonb_build_object('done', podcast_done, 'total', podcast_total)
  )
  from weighted;
$$;

-- ---------- the language: every level, plus the one being worked on ----------
create or replace function public.language_progress(p_user uuid, p_language text)
returns jsonb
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
  per as (
    select lvl.level, lvl.ord, public.level_progress(p_user, p_language, lvl.level) as p
      from lvl
  ),
  current as (
    -- The level being worked through: the lowest level that has not reached
    -- the certificate threshold, never above the stored level.  A learner at
    -- A1 with A0 unfinished is working on A0, and keeps reading A0's number.
    select coalesce(
      (select per.level from per
        where per.ord <= (select lvl.ord from lvl where lvl.level = (select level from stored))
          and (per.p ->> 'percent')::integer < 80
        order by per.ord
        limit 1),
      (select level from stored)) as level
  )
  select jsonb_build_object(
    'language', p_language,
    'current_level', (select level from current),
    -- kept for callers written against 015: the level this number measures
    'scope_level', (select level from current),
    'percent', coalesce((select (p ->> 'percent')::integer from per where level = (select level from current)), 0),
    'completed_items', coalesce((select (p ->> 'completed_items')::integer from per where level = (select level from current)), 0),
    'total_items', coalesce((select (p ->> 'total_items')::integer from per where level = (select level from current)), 0),
    'done_weight', coalesce((select (p ->> 'done_weight')::integer from per where level = (select level from current)), 0),
    'total_weight', coalesce((select (p ->> 'total_weight')::integer from per where level = (select level from current)), 0),
    'units', coalesce((select p -> 'units' from per where level = (select level from current)), '{"done":0,"total":0}'::jsonb),
    'stories', coalesce((select p -> 'stories' from per where level = (select level from current)), '{"done":0,"total":0}'::jsonb),
    'podcasts', coalesce((select p -> 'podcasts' from per where level = (select level from current)), '{"done":0,"total":0}'::jsonb),
    'levels', (
      select jsonb_agg(jsonb_build_object(
               'level', per.level,
               'percent', (per.p ->> 'percent')::integer,
               'completed_items', (per.p ->> 'completed_items')::integer,
               'total_items', (per.p ->> 'total_items')::integer,
               'units', per.p -> 'units',
               'stories', per.p -> 'stories',
               'podcasts', per.p -> 'podcasts',
               'certificate', (per.p ->> 'percent')::integer >= 80
             ) order by per.ord)
        from per
    )
  );
$$;

revoke all on function public.level_progress(uuid, text, text) from public;
revoke all on function public.language_progress(uuid, text) from public;
grant execute on function public.level_progress(uuid, text, text) to authenticated;
grant execute on function public.language_progress(uuid, text) to authenticated;

-- The stored percentage changes meaning, so every row is recomputed.
do $$
declare
  r record;
begin
  for r in select user_id, language_code from public.user_languages loop
    perform public.recalculate_language_progress(r.user_id, r.language_code);
  end loop;
end;
$$;

commit;
