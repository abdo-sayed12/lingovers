-- ============================================================
--  Rollback for 014_populate_libraries.sql
--
--  Removes the rows 014 copied into stories and podcasts and the
--  columns it added. The content_items rows it copied from are
--  untouched, so nothing is lost that 007 did not already hold.
--
--  What it cannot restore: progress rows a learner recorded against
--  these stories or podcasts. They are removed with the rows, because
--  the content they point at disappears.
-- ============================================================

begin;

delete from public.user_progress
 where content_type in ('story', 'podcast')
   and content_id in (
     select id from public.stories
      where slug in (select slug from public.content_items where slug not like 'cv1-%')
     union
     select id from public.podcasts
      where slug in (select slug from public.content_items where slug not like 'cv1-%')
   );

delete from public.stories
 where slug in (select slug from public.content_items where slug not like 'cv1-%');

delete from public.podcasts
 where slug in (select slug from public.content_items where slug not like 'cv1-%');

drop index if exists public.stories_slug_key;
drop index if exists public.podcasts_slug_key;

alter table public.stories drop column if exists slug;
alter table public.stories drop column if exists audio_minutes;
alter table public.podcasts drop column if exists slug;

alter table public.podcasts alter column quiz set default '[]'::jsonb;

commit;
