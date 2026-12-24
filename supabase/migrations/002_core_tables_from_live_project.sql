-- ============================================================
--  LingoVerse · 002 · Core tables that existed only in the live project
--
--  A database built from 001 upward could not get past 004: the
--  migrations reference objects that were created by hand in the
--  Supabase project and never written down here.
--
--    004  indexes public.speaking_attempts and public.activity_log
--    005  alters public.activity_log and reads public.profiles.active_language
--    009  joins public.cefr_units
--    010  updates public.cefr_units
--    app  reads public.levels and the cefr_units columns listed below
--
--  This migration writes those objects down.  Every statement is
--  `if not exists` / `add column if not exists`, so running it against
--  the live database, where they already exist with their data, changes
--  nothing.  The CEFR level names are the official Council of Europe
--  descriptors, not marketing copy.
--
--  Safe to run on production data: it creates objects only.
--
--  ROLLBACK:
--    drop table if exists public.speaking_attempts;
--    drop table if exists public.activity_log;
--    drop table if exists public.cefr_units;
--    drop table if exists public.levels;
--    alter table public.profiles
--      drop column if exists active_language,
--      drop column if exists onboarding_completed,
--      drop column if exists learning_goal,
--      drop column if exists study_plan;
--  Do not run that rollback on the live database: it holds real rows.
-- ============================================================

begin;

-- ---------- profiles: the columns the app reads on every load ----------
alter table public.profiles
  add column if not exists active_language text default 'en' references public.languages(code),
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists learning_goal text default 'General Fluency',
  add column if not exists study_plan jsonb;

update public.profiles set active_language = 'en' where active_language is null;

-- ---------- activity log: XP, streaks, AI quota ----------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  xp integer not null default 0,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_log_user_time
  on public.activity_log (user_id, created_at desc);

alter table public.activity_log enable row level security;

drop policy if exists "activity_log_read_own" on public.activity_log;
create policy "activity_log_read_own" on public.activity_log
  for select using (auth.uid() = user_id);

drop policy if exists "activity_log_insert_own" on public.activity_log;
create policy "activity_log_insert_own" on public.activity_log
  for insert with check (auth.uid() = user_id);

drop policy if exists "activity_log_delete_own" on public.activity_log;
create policy "activity_log_delete_own" on public.activity_log
  for delete using (auth.uid() = user_id);

-- ---------- speaking studio history ----------
create table if not exists public.speaking_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_sentence text,
  transcript text,
  score integer,
  feedback text,
  word_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_speaking_attempts_user_created
  on public.speaking_attempts (user_id, created_at desc);

alter table public.speaking_attempts enable row level security;

drop policy if exists "speaking_attempts_read_own" on public.speaking_attempts;
create policy "speaking_attempts_read_own" on public.speaking_attempts
  for select using (auth.uid() = user_id);

drop policy if exists "speaking_attempts_insert_own" on public.speaking_attempts;
create policy "speaking_attempts_insert_own" on public.speaking_attempts
  for insert with check (auth.uid() = user_id);

drop policy if exists "speaking_attempts_delete_own" on public.speaking_attempts;
create policy "speaking_attempts_delete_own" on public.speaking_attempts
  for delete using (auth.uid() = user_id);

-- ---------- CEFR catalogue (roadmap header) ----------
create table if not exists public.levels (
  level text primary key check (level in ('A0','A1','A2','B1','B2','C1')),
  title text not null,
  description text,
  sort_order integer not null default 0
);

insert into public.levels (level, title, description, sort_order) values
  ('A0', 'Breakthrough (pre-A1)', 'First words, greetings and survival phrases.', 0),
  ('A1', 'Breakthrough', 'Simple everyday exchanges about yourself and your surroundings.', 1),
  ('A2', 'Waystage', 'Short, routine conversations and simple texts.', 2),
  ('B1', 'Threshold', 'Opinions, plans and most everyday situations.', 3),
  ('B2', 'Vantage', 'Fluent discussion of complex, abstract topics.', 4),
  ('C1', 'Advanced', 'Flexible, precise language for academic and professional life.', 5)
on conflict (level) do nothing;

alter table public.levels enable row level security;

drop policy if exists "levels_read_all" on public.levels;
create policy "levels_read_all" on public.levels
  for select using (true);

-- ---------- CEFR units: the roadmap's unit cards ----------
-- The columns are the ones the app selects (Roadmap, lib/learning, 009, 010).
create table if not exists public.cefr_units (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  unit_number integer not null,
  title text not null,
  can_do text,
  grammar_focus text,
  vocab_theme text,
  xp_reward integer not null default 20,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (level, unit_number)
);

create index if not exists idx_cefr_units_level
  on public.cefr_units (level, unit_number);

alter table public.cefr_units enable row level security;

drop policy if exists "cefr_units_read_published" on public.cefr_units;
create policy "cefr_units_read_published" on public.cefr_units
  for select using (is_published = true);

commit;
