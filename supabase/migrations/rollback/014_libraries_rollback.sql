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

-- slug, audio_minutes and the slug indexes are part of the base schema (001),
-- not something 014 added, so they are left alone here: dropping them on a
-- database that already had them would take the app's own columns with them.

alter table public.podcasts alter column quiz set default '[]'::jsonb;

commit;
