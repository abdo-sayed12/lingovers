-- 009_remove_content_gates_and_add_story_audio.sql
-- 1. Remove every plan gate on content (content is free for all visitors, signed in or not)
DROP POLICY IF EXISTS stories_read_within_plan ON public.stories;
DROP POLICY IF EXISTS podcasts_read_within_plan ON public.podcasts;
DROP POLICY IF EXISTS content_items_read_within_plan ON public.content_items;
DROP POLICY IF EXISTS movie_clips_read_within_plan ON public.movie_clips;

-- 2. Unpublish all machine-generated cv1-* filler stubs so they never appear as lessons
UPDATE public.content_items
SET is_published = false
WHERE slug LIKE 'cv1-%' AND is_published = true;

-- 3. Add audio_url column to stories so spoken audio can be wired & played in StoryReader
ALTER TABLE public.stories
ADD COLUMN IF NOT EXISTS audio_url text;

-- 4. Create public Supabase Storage bucket for MP3 audio assets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('audio', 'audio', true, 10485760, ARRAY['audio/mpeg', 'audio/mp3'])
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'audio_public_read'
  ) THEN
    CREATE POLICY audio_public_read
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'audio');
  END IF;
END $$;
