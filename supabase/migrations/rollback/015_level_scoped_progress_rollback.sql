-- ============================================================
--  Rollback for 015_level_scoped_progress.sql
--
--  Restores the language-wide formula 013 introduced: units scoped to
--  one level, stories and podcasts counted across the whole language.
--  That version is only correct while the libraries are tiny; it is
--  restored here so the rollback leaves the database exactly as 013 did.
--
--  What it cannot restore: the percentages. Progress is derived, so they
--  are recalculated with the restored formula rather than recovered.
-- ============================================================

begin;

drop function if exists public.language_progress(uuid, text);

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

grant execute on function public.language_progress_percent(uuid, text) to authenticated;
grant execute on function public.recalculate_language_progress(uuid, text) to authenticated;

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
