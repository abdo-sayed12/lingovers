-- ============================================================
--  LingoVerse · 017 · The four app tables that were never written down
--
--  The app reads and writes these tables, but no migration created them:
--  they were made by hand in the live project.
--
--    placement_questions  the placement test's question bank; without it
--                         the placement screen sits on "Loading"
--    user_skills          the four skill scores per language and level,
--                         written by lib/learning.ts bumpSkill
--    writing_drafts       the learner's saved writing draft, one per user
--    writing_feedback     the writing coach's stored verdicts
--
--  Settings' delete-my-data button clears three of them, so on a database
--  built from the repo's migrations it errors on a missing relation.
--
--  The definitions below are the live project's own, taken from
--  information_schema and pg_get_constraintdef on 2026-12-24: same
--  columns, defaults, foreign keys, checks, unique keys and RLS
--  policies. Nothing here is invented and nothing existing is altered:
--  every statement is create-if-not-exists or drop-policy-if-exists
--  followed by its create, so running it against the live database
--  changes nothing at all.
--
--  ROLLBACK: see supabase/migrations/rollback/017_undocumented_app_tables_rollback.sql
-- ============================================================

begin;

-- ---------- 1. placement test question bank ----------
create table if not exists public.placement_questions (
  id uuid primary key default gen_random_uuid(),
  level text not null references public.levels(level),
  section text not null,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  answer_index integer not null,
  sort_order integer not null unique
);

alter table public.placement_questions enable row level security;

drop policy if exists "placement_questions_read" on public.placement_questions;
create policy "placement_questions_read" on public.placement_questions
  for select using (true);

-- ---------- 2. per-skill scores ----------
create table if not exists public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  language_code text not null references public.languages(code),
  level text not null references public.levels(level),
  skill text not null check (skill in ('reading','writing','speaking','listening')),
  score integer not null default 0 check (score between 0 and 100),
  updated_at timestamptz not null default now(),
  unique (user_id, language_code, level, skill)
);

alter table public.user_skills enable row level security;

drop policy if exists "user_skills_own" on public.user_skills;
create policy "user_skills_own" on public.user_skills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- 3. one saved writing draft per learner ----------
create table if not exists public.writing_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'My First Writing Task',
  content text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id)
);

drop trigger if exists writing_drafts_set_updated_at on public.writing_drafts;
create trigger writing_drafts_set_updated_at before update on public.writing_drafts
  for each row execute function public.set_updated_at();

alter table public.writing_drafts enable row level security;

drop policy if exists "writing_drafts_own" on public.writing_drafts;
create policy "writing_drafts_own" on public.writing_drafts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- 4. writing coach verdicts ----------
create table if not exists public.writing_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  score integer not null,
  cefr text not null,
  suggestions jsonb not null default '[]'::jsonb,
  engine text not null default 'rules',
  created_at timestamptz not null default now()
);

alter table public.writing_feedback enable row level security;

drop policy if exists "writing_feedback_own" on public.writing_feedback;
create policy "writing_feedback_own" on public.writing_feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

commit;
