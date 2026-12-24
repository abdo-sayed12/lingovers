-- ============================================================
--  LingoVerse · 014 · Populate the reading and listening libraries
--
--  The app's reading and listening screens read `stories` and
--  `podcasts`, while the content library that shipped in 007 wrote
--  `content_items`. Nothing ever copied one into the other, so on a
--  fresh database both libraries were empty, the progress formula
--  (unit 20, story 20, podcast 15) had no stories or podcasts to
--  count, and the certificate threshold could never be reached the
--  way it was designed. This migration makes the libraries real.
--
--  The shapes line up, which is why this is a copy rather than a
--  re-modelling:
--    content_items.body.chapters  [{number,title,content}]  ->  stories.chapters
--    content_items.body.turns     [{speaker,text}]          ->  podcasts.transcript
--    content_items.body.quiz      {question,options,correct,explanation}
--                                                          ->  podcasts.quiz
--  and the provenance columns 006 added to both tables carry over
--  row by row, so a story still says where it came from.
--
--  The column names here are the ones the live database and the app
--  actually use: stories.chapters (not content), stories.cover and
--  stories.audio_minutes (not cover_url / audio_url / audio_duration_seconds),
--  podcasts.cover (not cover_url). 001 now defines those tables in that
--  shape, so a fresh database and the live project agree. slug and
--  audio_minutes are part of the base schema now; the if-not-exists
--  statements below stay so this still runs on a database created before
--  that correction.
--  podcasts.quiz is an object in the app (Listening.tsx reads
--  episode.quiz.correct), so its default becomes an empty object.
--
--  What is mapped, and what is not:
--    reading   -> stories    (body.chapters copied as chapters)
--    dialogue  -> stories    (the turns joined into one chapter, genre 'dialogue')
--    listening -> podcasts   (turns as transcript, quiz as the episode quiz)
--    writing_topic and conversation_topic are prompts, not library
--    material, so they stay out.
--  Only the 007 library is mapped. The curriculum's own unit texts
--  (slugs starting cv1-) are deliberately left out: adding 1,058 of
--  them would change every learner's progress denominator, which is a
--  decision, not a migration.
--
--  Re-runnable: upserts on slug, so running it twice changes nothing.
--  Safe on production data: it adds two columns and inserts rows whose
--  slugs did not exist before.
--
--  ROLLBACK: see supabase/migrations/rollback/014_libraries_rollback.sql
-- ============================================================

begin;

-- ---------- 1. the columns the app reads ----------
alter table public.stories add column if not exists slug text;
alter table public.stories add column if not exists audio_minutes integer;
alter table public.podcasts add column if not exists slug text;

create unique index if not exists stories_slug_key on public.stories (slug);
create unique index if not exists podcasts_slug_key on public.podcasts (slug);

-- Listening.tsx treats quiz as one object, not an array.
alter table public.podcasts alter column quiz set default '{}'::jsonb;

-- ---------- 2. reading and dialogue material becomes stories ----------
insert into public.stories
  (slug, title, author, language_code, level, genre, cover, audio_minutes,
   word_count, chapters_count, chapters, vocab_words,
   is_published, source_type, source_title, source_author, source_url, license,
   license_url, is_adapted, adaptation_note)
select c.slug,
       c.title,
       c.source_author,
       c.language_code,
       c.cefr_level,
       case when c.category = 'dialogue' then 'dialogue'
            else coalesce(c.tags[1], 'reading') end,
       '📖',
       greatest(1, round(coalesce(c.word_count, 0) / 150.0))::integer,
       coalesce(c.word_count, 0),
       case when c.category = 'reading'
            then greatest(1, coalesce(jsonb_array_length(c.body -> 'chapters'), 1))
            else 1 end,
       case
         when c.category = 'reading' and jsonb_typeof(c.body -> 'chapters') = 'array'
           then c.body -> 'chapters'
         else jsonb_build_array(jsonb_build_object(
                'number', 1,
                'title', c.title,
                'content', coalesce(
                  (select string_agg(t ->> 'text', ' ' order by ord)
                     from jsonb_array_elements(coalesce(c.body -> 'turns', '[]'::jsonb))
                          with ordinality as x(t, ord)),
                  c.title)))
       end,
       '[]'::jsonb,
       c.is_published,
       c.source_type,
       c.source_title,
       c.source_author,
       c.source_url,
       c.license,
       c.license_url,
       coalesce(c.is_adapted, false),
       c.adaptation_note
  from public.content_items c
 where c.category in ('reading', 'dialogue')
   and c.slug not like 'cv1-%'
on conflict (slug) do update
  set title = excluded.title,
      author = excluded.author,
      language_code = excluded.language_code,
      level = excluded.level,
      genre = excluded.genre,
      word_count = excluded.word_count,
      chapters_count = excluded.chapters_count,
      cover = excluded.cover,
      audio_minutes = excluded.audio_minutes,
      chapters = excluded.chapters,
      is_published = excluded.is_published,
      source_type = excluded.source_type,
      source_title = excluded.source_title,
      source_author = excluded.source_author,
      source_url = excluded.source_url,
      license = excluded.license,
      license_url = excluded.license_url,
      is_adapted = excluded.is_adapted,
      adaptation_note = excluded.adaptation_note;

-- ---------- 3. listening material becomes podcasts ----------
insert into public.podcasts
  (slug, title, hosts, language_code, level, episode_number, duration_seconds,
   audio_url, cover, transcript, words, quiz, is_published, source_type,
   source_title, source_author, source_url, license, license_url, is_adapted,
   adaptation_note)
select c.slug,
       c.title,
       coalesce(c.source_author, 'LingoVerse Studio'),
       c.language_code,
       c.cefr_level,
       row_number() over (partition by c.language_code order by c.slug),
       -- No audio file exists for these episodes; the app speaks the transcript
       -- with its neural voice, so the duration is the reading time at 150 wpm.
       greatest(30, round(coalesce(c.word_count, 0) * 60.0 / 150.0)::integer),
       null,
       '🎙️',
       coalesce(c.body -> 'turns', '[]'::jsonb),
       coalesce(c.body -> 'words', '{}'::jsonb),
       case when jsonb_typeof(c.body -> 'quiz') = 'object'
            then c.body -> 'quiz' else '{}'::jsonb end,
       c.is_published,
       c.source_type,
       c.source_title,
       c.source_author,
       c.source_url,
       c.license,
       c.license_url,
       coalesce(c.is_adapted, false),
       c.adaptation_note
  from public.content_items c
 where c.category = 'listening'
   and c.slug not like 'cv1-%'
on conflict (slug) do update
  set title = excluded.title,
      hosts = excluded.hosts,
      cover = excluded.cover,
      language_code = excluded.language_code,
      level = excluded.level,
      episode_number = excluded.episode_number,
      duration_seconds = excluded.duration_seconds,
      transcript = excluded.transcript,
      words = excluded.words,
      quiz = excluded.quiz,
      is_published = excluded.is_published,
      source_type = excluded.source_type,
      source_title = excluded.source_title,
      source_author = excluded.source_author,
      source_url = excluded.source_url,
      license = excluded.license,
      license_url = excluded.license_url,
      is_adapted = excluded.is_adapted,
      adaptation_note = excluded.adaptation_note;

commit;
