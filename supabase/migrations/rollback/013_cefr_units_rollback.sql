-- ============================================================
--  Rollback for 013_cefr_units_per_language.sql
--
--  Puts cefr_units back to one shared, language-less unit table and
--  removes the language-scoped progress functions.
--
--  What it cannot restore: the percentages 013 recalculated. Progress is
--  derived, not stored history, so it is recomputed rather than lost, but
--  a rollback leaves the numbers as 013 wrote them until something
--  recalculates again. Completions recorded against curriculum rows are
--  removed with those rows, because the units they reference disappear.
--
--  Order matters: rows first, then the key they depend on, then the column.
-- ============================================================

begin;

drop function if exists public.recalculate_language_progress(uuid, text);
drop function if exists public.language_progress_percent(uuid, text);

-- The units this migration added. Progress rows that reference them go with
-- them (user_progress.content_id is not a foreign key, so delete explicitly).
delete from public.user_progress
 where content_type = 'unit'
   and content_id in (select id from public.cefr_units where curriculum_slug is not null);

delete from public.cefr_units where curriculum_slug is not null;

drop index if exists public.cefr_units_curriculum_slug_key;
drop index if exists public.cefr_units_language_level_number_key;

alter table public.cefr_units drop column if exists curriculum_slug;
alter table public.cefr_units drop column if exists language_code;

alter table public.cefr_units
  add constraint cefr_units_level_unit_number_key unique (level, unit_number);

commit;
