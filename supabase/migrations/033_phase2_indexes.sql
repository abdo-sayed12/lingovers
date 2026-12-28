-- 033_phase2_indexes.sql
-- Adds missing composite indexes on high-traffic content tables and user-owned
-- attempt/feedback tables, and drops the redundant single-column user_progress index.

CREATE INDEX IF NOT EXISTS idx_stories_lang_pub_level
  ON public.stories (language_code, is_published, level);

CREATE INDEX IF NOT EXISTS idx_podcasts_lang_pub_level
  ON public.podcasts (language_code, is_published, level);

CREATE INDEX IF NOT EXISTS idx_movie_clips_lang_pub_level
  ON public.movie_clips (language_code, is_published, level);

CREATE INDEX IF NOT EXISTS idx_speaking_attempts_user_recent
  ON public.speaking_attempts (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_placement_attempts_user_recent
  ON public.placement_attempts (user_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS idx_writing_feedback_user_recent
  ON public.writing_feedback (user_id, created_at DESC);

DROP INDEX IF EXISTS public.idx_progress_user;
