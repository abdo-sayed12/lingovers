-- ============================================================
--  LingoVerse · 015 · Level-scoped progress
--
--  013 made the unit side of progress language-scoped. The story and
--  podcast side was still counted language-wide: every story in the
--  language (weight 20) and every podcast (weight 15) was in the
--  denominator, whatever level the learner was on. With two library
--  items that was invisible; with a real library it is a bug - adding
--  content at B2 would lower an A0 learner's percentage.
--
--  This migration measures all three tracks inside the same level:
--
--    scope level = highest level in which the learner completed a unit,
--                  never above the level stored on their row
--    total       = that level's units + that level's stories +
--                  that level's podcasts
--    done        = the ones they completed
--
--  So a learner who finishes one level completely reads 100%, one who
--  finishes half of it reads half, and content added at a level they
--  have not reached cannot move their number.
--
--  The 80% certificate threshold is untouched.
--
--  ROLLBACK: see supabase/migrations/rollback/015_level_scoped_progress_rollback.sql
-- ============================================================

begin;

-- One function that answers the whole question, so the percentage, the
-- explanation shown next to it and the stored row cannot disagree.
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
  counts as (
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
      (select count(*) from public.stories s
        where s.language_code = p_language
          and s.level = (select level from scope_level)
          and s.is_published) as story_total,
      (select count(*) from public.user_progress up
         join public.stories s on s.id = up.content_id
        where up.user_id = p_user
          and up.content_type = 'story'
          and up.status = 'completed'
          and s.language_code = p_language
          and s.level = (select level from scope_level)) as story_done,
      (select count(*) from public.podcasts p
        where p.language_code = p_language
          and p.level = (select level from scope_level)
          and p.is_published) as podcast_total,
      (select count(*) from public.user_progress up
         join public.podcasts p on p.id = up.content_id
        where up.user_id = p_user
          and up.content_type = 'podcast'
          and up.status = 'completed'
          and p.language_code = p_language
          and p.level = (select level from scope_level)) as podcast_done
  ),
  weighted as (
    select unit_total, unit_done, story_total, story_done, podcast_total, podcast_done,
           unit_total * 20 + story_total * 20 + podcast_total * 15 as total_weight,
           unit_done * 20 + story_done * 20 + podcast_done * 15 as done_weight
      from counts
  )
  select jsonb_build_object(
    'language', p_language,
    'scope_level', (select level from scope_level),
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

-- Kept with the same signature 013 introduced, now level-scoped through the
-- function above.
create or replace function public.language_progress_percent(p_user uuid, p_language text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((public.language_progress(p_user, p_language) ->> 'percent')::integer, 0);
$$;

create or replace function public.recalculate_language_progress(p_user uuid, p_language text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  v := public.language_progress(p_user, p_language);

  update public.user_languages
     set progress = (v ->> 'percent')::integer,
         lessons_completed = (v ->> 'completed_items')::integer,
         last_active_at = now()
   where user_id = p_user
     and language_code = p_language;

  return (v ->> 'percent')::integer;
end;
$$;

revoke all on function public.language_progress(uuid, text) from public;
revoke all on function public.language_progress_percent(uuid, text) from public;
revoke all on function public.recalculate_language_progress(uuid, text) from public;
grant execute on function public.language_progress(uuid, text) to authenticated;
grant execute on function public.language_progress_percent(uuid, text) to authenticated;
grant execute on function public.recalculate_language_progress(uuid, text) to authenticated;

-- Every stored percentage now means something different, so recompute them all.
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
