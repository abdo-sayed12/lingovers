-- 032_ai_exams.sql
-- Persists generated AI exams, their pre-generated audio URLs/statuses, learner
-- answers, and post-exam grade results so page reloads never discard clips and
-- pending/failed audio clips can be backfilled server-side.

CREATE TABLE IF NOT EXISTS public.ai_exams (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language_code text NOT NULL DEFAULT 'en',
  language_name text NOT NULL DEFAULT 'English',
  level text NOT NULL DEFAULT 'B1',
  exam_mode text NOT NULL DEFAULT 'official',
  difficulty text NOT NULL DEFAULT 'hard',
  title text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  grade_result jsonb,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'graded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_exams_user_recent
  ON public.ai_exams (user_id, created_at DESC);

ALTER TABLE public.ai_exams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ai_exams_own ON public.ai_exams;
CREATE POLICY ai_exams_own ON public.ai_exams
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow WAV alongside MP3 in the public `audio` bucket so Gemini neural TTS
-- fallback clips can also be stored under exam-audio/.
UPDATE storage.buckets
   SET allowed_mime_types = ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav']
 WHERE id = 'audio';
