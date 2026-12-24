-- ============================================================
--  Rollback for 016_podcast_episodes.sql
--
--  Removes the episodes generated from the curriculum's unit dialogues
--  (slugs ending -dialogue-episode) and the progress rows recorded
--  against them. The dialogues themselves stay: they belong to 012.
--
--  What it cannot restore: the listening progress a learner recorded on
--  these episodes. Progress is derived, so the percentages are
--  recalculated after the delete rather than recovered.
-- ============================================================

begin;

delete from public.user_progress
 where content_type = 'podcast'
   and content_id in (select id from public.podcasts where slug like 'cv1-%-episode');

delete from public.podcasts where slug like 'cv1-%-episode';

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
