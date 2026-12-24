-- ============================================================
--  LingoVerse · 016 · Listening library: one episode per unit dialogue
--
--  014 filled the listening library from 007, which wrote two
--  listening items in total (one Arabic, one English). Ten languages
--  had no episode at all. This migration makes the listening library
--  real from material that already exists: the curriculum's own unit
--  dialogues, which are written per language and per level (011/012).
--
--  Nothing is invented. For each unit dialogue with at least four
--  turns this migration creates one podcast episode:
--
--    title       the dialogue's opening line, which reads like an
--                episode and is what a listener hears first
--    transcript  the dialogue's own turns, speaker labels and text
--    quiz        "which line appears in this dialogue?" - the answer
--                is a line from this dialogue, the three distractors
--                are lines from other dialogues at the same language
--                and level, and the order is a stable hash of the
--                episode slug so the correct answer is not always in
--                the same place
--    duration    reading time at 150 words per minute (no audio file
--                exists; the app speaks the transcript with its voice)
--    level       the unit's level, so 015's level-scoped progress
--                counts it against the level it belongs to
--
--  The quiz question is the one piece of copy written for this
--  migration: one short question per language, in that language, like
--  the unit "can do" lines in 011.
--
--  Re-runnable: upserts on slug. Episodes whose dialogue has fewer than
--  four turns are not created, so a thin unit shows up as a lower
--  episode count rather than a padded one.
--
--  ROLLBACK: see supabase/migrations/rollback/016_podcast_episodes_rollback.sql
-- ============================================================

begin;

with question(language_code, text) as (
  values
    ('ar', 'أي جملة وردت في هذا الحوار؟'),
    ('de', 'Welcher Satz kommt in diesem Dialog vor?'),
    ('en', 'Which line appears in this dialogue?'),
    ('es', '¿Qué frase aparece en este diálogo?'),
    ('fr', 'Quelle phrase apparaît dans ce dialogue ?'),
    ('it', 'Quale frase compare in questo dialogo?'),
    ('ja', 'この会話に出てくる文はどれですか。'),
    ('ko', '이 대화에 나오는 문장은 무엇입니까?'),
    ('pt', 'Qual frase aparece neste diálogo?'),
    ('ru', 'Какая фраза есть в этом диалоге?'),
    ('tr', 'Bu diyalogda hangi cümle geçiyor?'),
    ('zh', '哪句话出现在这段对话里？')
),
dialogue as (
  select c.slug,
         c.language_code,
         c.cefr_level,
         c.title,
         c.body -> 'turns' as turns,
         coalesce(c.body ->> 'unit_slug', '') as unit_slug,
         cu.unit_number
    from public.content_items c
    left join public.curriculum_units cu on cu.slug = c.body ->> 'unit_slug'
   where c.category = 'dialogue'
     and c.slug like 'cv1-%'
     and c.is_published
     and jsonb_array_length(coalesce(c.body -> 'turns', '[]'::jsonb)) >= 4
),
line as (
  select d.slug as episode_slug,
         d.language_code,
         d.cefr_level,
         t.value ->> 'text' as line,
         t.ord as turn_no
    from dialogue d,
         jsonb_array_elements(d.turns) with ordinality as t(value, ord)
   where length(trim(coalesce(t.value ->> 'text', ''))) > 0
),
answer as (
  select distinct on (episode_slug) episode_slug, line
    from line
   order by episode_slug, length(line) desc, turn_no
),
-- Candidate distractors: lines from other dialogues at the same language and
-- level, so a wrong option is still plausible to a learner at that level.
pool as (
  select distinct a.episode_slug, l.line, md5(a.episode_slug || l.line) as ordering
    from answer a
    join dialogue d2 on d2.language_code = (select d3.language_code from dialogue d3 where d3.slug = a.episode_slug)
                    and d2.cefr_level = (select d4.cefr_level from dialogue d4 where d4.slug = a.episode_slug)
    join line l on l.episode_slug = d2.slug
   where l.episode_slug <> a.episode_slug
     and l.line <> a.line
),
distractor as (
  select episode_slug, line, ordering,
         row_number() over (partition by episode_slug order by ordering) as rn
    from pool
),
options as (
  select a.episode_slug,
         jsonb_agg(x.line order by x.ordering) as options
    from answer a
    cross join lateral (
      select a.line, md5(a.episode_slug || a.line) as ordering
      union all
      select d.line, d.ordering from distractor d
       where d.episode_slug = a.episode_slug and d.rn <= 3
    ) x
   group by a.episode_slug
),
quiz as (
  select o.episode_slug,
         jsonb_build_object(
           'question', q.text,
           'options', o.options,
           'correct', (
             select (ord - 1)
               from jsonb_array_elements_text(o.options) with ordinality as e(value, ord)
              where e.value = (select a.line from answer a where a.episode_slug = o.episode_slug)
              limit 1
           ),
           'explanation', ''
         ) as quiz
    from options o
    join dialogue d on d.slug = o.episode_slug
    join question q on q.language_code = d.language_code
   where jsonb_array_length(o.options) >= 2
),
episode as (
  select d.slug,
         d.language_code,
         d.cefr_level,
         d.unit_number,
         d.turns,
         left(trim(coalesce(d.turns -> 0 ->> 'text', d.title)), 90) as title,
         greatest(30, round((
           select sum(array_length(regexp_split_to_array(trim(t.value ->> 'text'), '\s+'), 1))
             from jsonb_array_elements(d.turns) t
         ) * 60.0 / 150.0)::integer) as duration_seconds,
         z.quiz
    from dialogue d
    join quiz z on z.episode_slug = d.slug
)
insert into public.podcasts
  (slug, title, hosts, language_code, level, episode_number, duration_seconds,
   audio_url, cover_url, transcript, words, quiz, is_published, source_type,
   source_title, source_author, source_url, license, license_url, is_adapted,
   adaptation_note)
select e.slug || '-episode',
       e.title,
       'LingoVerse Studio',
       e.language_code,
       e.cefr_level,
       row_number() over (partition by e.language_code
                          order by (case e.cefr_level
                                      when 'A0' then 0 when 'A1' then 1 when 'A2' then 2
                                      when 'B1' then 3 when 'B2' then 4 when 'C1' then 5 end),
                                   coalesce(e.unit_number, 9999), e.slug),
       e.duration_seconds,
       null,
       null,
       e.turns,
       '{}'::jsonb,
       e.quiz,
       true,
       'open_license',
       'Tatoeba sentences, assembled per unit',
       'Tatoeba contributors',
       'https://tatoeba.org',
       'CC BY 2.0 FR',
       'https://creativecommons.org/licenses/by/2.0/fr/',
       true,
       'Episode transcript is the unit dialogue from migration 012, assembled from '
       'Tatoeba sentences (ids in the dialogue body); the quiz is generated from the '
       'same transcript. No audio file: the app speaks the transcript.'
  from episode e
on conflict (slug) do update
  set title = excluded.title,
      hosts = excluded.hosts,
      language_code = excluded.language_code,
      level = excluded.level,
      episode_number = excluded.episode_number,
      duration_seconds = excluded.duration_seconds,
      transcript = excluded.transcript,
      quiz = excluded.quiz,
      is_published = true,
      source_type = excluded.source_type,
      source_title = excluded.source_title,
      source_author = excluded.source_author,
      source_url = excluded.source_url,
      license = excluded.license,
      license_url = excluded.license_url,
      is_adapted = excluded.is_adapted,
      adaptation_note = excluded.adaptation_note;

commit;
