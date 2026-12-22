-- ============================================================
--  LingoVers · Draft Performance Indexes Migration (004)
--  NOT executed on production automatically.
--  Review & run EXPLAIN ANALYZE before/after in Supabase SQL Editor.
-- ============================================================

-- Speeds up Reading library filtering by active language & CEFR level
create index if not exists idx_stories_lang_level
  on public.stories (language_code, level, created_at);

-- Speeds up Roadmap & Reading progress lookups per user and content type
create index if not exists idx_user_progress_user_type
  on public.user_progress (user_id, content_type, status);

-- Speeds up Speaking Studio saved history ordered by newest first
create index if not exists idx_speaking_attempts_user_recent
  on public.speaking_attempts (user_id, created_at desc);

-- Speeds up Vocabulary deck & flashcard queries per user + language
create index if not exists idx_vocabulary_user_lang
  on public.vocabulary (user_id, language_code, next_review_at);

-- Speeds up daily AI quota count & daily XP queries on activity_log
create index if not exists idx_activity_user_action_time
  on public.activity_log (user_id, action, created_at desc);

-- How to verify in Supabase SQL Editor:
-- EXPLAIN ANALYZE
--   SELECT id, slug, title, author, level, genre, audio_minutes, word_count, chapters_count
--   FROM public.stories
--   WHERE language_code = 'en'
--   ORDER BY created_at
--   LIMIT 24;
