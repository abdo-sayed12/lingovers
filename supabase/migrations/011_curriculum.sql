-- ============================================================
--  LingoVerse · 011 · Curriculum structure
--
--  A curriculum is a language, a level, a unit, and inside each unit
--  vocabulary, a text or dialogue, and exercises.  Units are stable
--  rows; the material inside them comes from the seed migration that
--  follows (012), which the pipeline in `pipeline/` regenerates.
--
--  Why new tables and not only content_items:
--    content_items holds one row per reusable reading / dialogue /
--    listening item, which is exactly what a unit's text is.  Units,
--    the word list and the exercise bank are relational (a unit owns
--    many words and many exercises, and a word is unique inside its
--    unit), so they get their own tables with real keys.  Unit texts
--    still land in content_items so the existing reader keeps working.
--
--  Provenance: every row carries source_title, source_url, license and
--  license_url.  A row without a licence cannot be inserted: the
--  columns are NOT NULL, mirroring the guarantee content_items makes.
--
--  Safe to run on production data: it only creates objects, plus two
--  language rows the catalogue was missing (Portuguese and Korean were
--  already used by content_items but never inserted into languages).
--
--  ROLLBACK (see supabase/migrations/rollback/011_curriculum_rollback.sql):
--    drop view  public.curriculum_overview;
--    drop table public.curriculum_exercises;
--    drop table public.curriculum_vocab;
--    drop table public.curriculum_units;
--    -- then, only if you also want the seeded content gone:
--    delete from public.content_items where slug like 'cv1-%';
--  Nothing here alters or drops an existing column, so a rollback
--  cannot lose user data: progress rows reference content by uuid and
--  the seeded content_items rows are new slugs.
-- ============================================================

begin;

-- The catalogue in 001 lists ten languages; the app supports twelve.
insert into public.languages (code, name, flag) values
  ('pt', 'Portuguese', 'PT'),
  ('ko', 'Korean', 'KR')
on conflict (code) do nothing;

create table if not exists public.curriculum_units (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  language_code text not null references public.languages(code),
  cefr_level text not null check (cefr_level in ('A0','A1','A2','B1','B2','C1')),
  unit_number integer not null check (unit_number > 0),
  title text not null,
  can_do text not null,
  word_count integer not null default 0 check (word_count >= 0),
  source_type text not null default 'open_license'
    check (source_type in ('original','public_domain','open_license')),
  source_title text not null,
  source_url text,
  license text not null check (length(trim(license)) > 0),
  license_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (language_code, cefr_level, unit_number)
);

create table if not exists public.curriculum_vocab (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.curriculum_units(id) on delete cascade,
  lemma text not null,
  pos text not null,
  ipa text,
  gloss text not null,
  gloss_language text not null default 'en',
  frequency_rank integer,
  corpus_count integer,
  per_million numeric(10,1),
  example_sentence text,
  example_sentence_id bigint,
  -- Human recording of the example sentence, when Tatoeba has one under a
  -- licence a paid product can carry.  The app plays this before its TTS.
  example_audio_url text,
  example_audio_license text,
  example_audio_attribution text,
  source_title text not null,
  source_url text,
  license text not null check (length(trim(license)) > 0),
  license_url text,
  share_alike boolean not null default false,
  created_at timestamptz not null default now(),
  unique (unit_id, lemma)
);

create table if not exists public.curriculum_exercises (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.curriculum_units(id) on delete cascade,
  kind text not null check (kind in ('multiple_choice','fill_blank','listening','sentence_build')),
  instruction text not null,
  prompt text not null default '',
  answer text not null,
  options jsonb not null default '[]'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  -- Human recording of the sentence this exercise is built from, when one
  -- exists under an acceptable licence; NULL means the app uses its TTS.
  audio_url text,
  audio_license text,
  source_title text not null,
  source_url text,
  license text not null check (length(trim(license)) > 0),
  license_url text,
  created_at timestamptz not null default now(),
  constraint curriculum_exercises_mc_needs_options check (
    kind <> 'multiple_choice' or jsonb_array_length(options) >= 2
  )
);

create index if not exists idx_curriculum_units_level
  on public.curriculum_units (language_code, cefr_level, unit_number) where is_published;
create index if not exists idx_curriculum_vocab_unit
  on public.curriculum_vocab (unit_id, frequency_rank);
create index if not exists idx_curriculum_vocab_lemma
  on public.curriculum_vocab (lemma);
create index if not exists idx_curriculum_exercises_unit
  on public.curriculum_exercises (unit_id, kind);

drop trigger if exists curriculum_units_set_updated_at on public.curriculum_units;
create trigger curriculum_units_set_updated_at before update on public.curriculum_units
  for each row execute function public.set_updated_at();

alter table public.curriculum_units enable row level security;
alter table public.curriculum_vocab enable row level security;
alter table public.curriculum_exercises enable row level security;

drop policy if exists "curriculum_units_read_published" on public.curriculum_units;
create policy "curriculum_units_read_published" on public.curriculum_units
  for select using (is_published = true);

drop policy if exists "curriculum_vocab_read_published" on public.curriculum_vocab;
create policy "curriculum_vocab_read_published" on public.curriculum_vocab
  for select using (
    exists (select 1 from public.curriculum_units u
             where u.id = curriculum_vocab.unit_id and u.is_published)
  );

drop policy if exists "curriculum_exercises_read_published" on public.curriculum_exercises;
create policy "curriculum_exercises_read_published" on public.curriculum_exercises
  for select using (
    exists (select 1 from public.curriculum_units u
             where u.id = curriculum_exercises.unit_id and u.is_published)
  );

-- Coverage in one query: units, words and exercises per language and level.
create or replace view public.curriculum_overview as
select u.language_code,
       u.cefr_level,
       count(distinct u.id) as units,
       count(distinct v.id) as words,
       count(distinct e.id) as exercises,
       count(distinct v.lemma) as distinct_lemmas
  from public.curriculum_units u
  left join public.curriculum_vocab v on v.unit_id = u.id
  left join public.curriculum_exercises e on e.unit_id = u.id
 group by 1, 2;

commit;
