-- ============================================================
--  LingoVerse · Initial schema
--  Run this once in Supabase → SQL Editor for a new project.
--  Public content is readable; personal rows are protected by RLS.
--  Privileged writes (plans, certificates) use the service-role key
--  from the backend only — never from the browser.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- 1. Profiles (one row per auth user) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  avatar_url text,
  native_language text default 'ar',
  current_level text default 'A0' check (current_level in ('A0','A1','A2','B1','B2','C1')),
  daily_goal_xp integer not null default 50 check (daily_goal_xp between 10 and 500),
  streak_days integer not null default 0,
  last_active date,
  plan text not null default 'spark' check (plan in ('spark','flow','fluent','guardian')),
  plan_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 2. Language catalogue ----------
create table if not exists public.languages (
  code text primary key,
  name text not null,
  flag text not null,
  is_active boolean not null default true
);

-- The catalogue has to hold every language the app ships, in the same
-- migration that creates it: content_items (007) and the curriculum (011)
-- reference these codes, and a missing row breaks the foreign key on a
-- database that runs the migrations from scratch.
insert into public.languages (code, name, flag) values
  ('en','English','GB'), ('es','Spanish','ES'), ('fr','French','FR'),
  ('de','German','DE'), ('ar','Arabic','SA'), ('zh','Chinese','CN'),
  ('ja','Japanese','JP'), ('it','Italian','IT'), ('tr','Turkish','TR'),
  ('ru','Russian','RU'), ('pt','Portuguese','PT'), ('ko','Korean','KR')
on conflict (code) do nothing;

-- ---------- 3. Progress per language ----------
create table if not exists public.user_languages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  language_code text not null references public.languages(code),
  level text not null default 'A0' check (level in ('A0','A1','A2','B1','B2','C1')),
  progress integer not null default 0 check (progress between 0 and 100),
  lessons_completed integer not null default 0,
  minutes_studied integer not null default 0,
  is_active boolean not null default true,
  last_active_at timestamptz default now(),
  started_at timestamptz not null default now(),
  unique (user_id, language_code)
);

-- ---------- 4. Public learning content ----------
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  author text not null default 'LingoVerse Studio',
  language_code text not null references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  genre text not null default 'Story',
  cover text not null default '📖',
  audio_minutes integer not null default 5,
  word_count integer not null default 0,
  chapters_count integer not null default 1,
  chapters jsonb not null default '[]'::jsonb,
  vocab_words jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.podcasts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  hosts text not null default 'LingoVerse Hosts',
  language_code text not null references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  episode_number integer not null default 1,
  duration_seconds integer not null default 300,
  cover text not null default '🎙️',
  audio_url text,
  transcript jsonb not null default '[]'::jsonb,
  words jsonb not null default '{}'::jsonb,
  quiz jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.movie_clips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  scene_name text,
  language_code text not null references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  video_url text,
  thumbnail_url text,
  duration_seconds integer,
  subtitles jsonb not null default '[]'::jsonb,
  phrases jsonb not null default '[]'::jsonb,
  rights_note text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  language_code text not null references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  unit_number integer,
  title text not null,
  description text,
  skill text not null check (skill in ('reading','writing','speaking','listening','mixed')),
  duration_minutes integer,
  xp_reward integer not null default 20,
  content jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- 5. Spaced-repetition vocabulary ----------
create table if not exists public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  word text not null,
  ipa text,
  meaning text,
  language_code text not null references public.languages(code),
  level text check (level in ('A0','A1','A2','B1','B2','C1')),
  source_type text check (source_type in ('podcast','story','clip','manual')),
  source_id uuid,
  ease_factor numeric not null default 2.5,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  next_review_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, word, language_code)
);
create index if not exists idx_vocabulary_due on public.vocabulary(user_id, next_review_at);

-- ---------- 6. Progress, notes, placement ----------
create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_type text not null check (content_type in ('story','podcast','clip','lesson')),
  content_id uuid not null,
  status text not null default 'in_progress' check (status in ('not_started','in_progress','completed')),
  progress_pct integer not null default 0 check (progress_pct between 0 and 100),
  score integer,
  time_spent_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, content_type, content_id)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content_type text,
  content_id uuid,
  timestamp_seconds integer,
  note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.placement_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  language_code text references public.languages(code),
  answers jsonb not null default '{}'::jsonb,
  score_pct integer,
  estimated_level text check (estimated_level in ('A0','A1','A2','B1','B2','C1')),
  time_spent_seconds integer,
  completed_at timestamptz default now()
);

-- ---------- 7. Certificates, subscriptions, AI usage ----------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  language_code text references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  exam_score integer,
  verification_code text unique not null,
  is_public boolean not null default true,
  issued_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text not null check (plan in ('spark','flow','fluent','guardian')),
  status text not null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  tokens_used integer not null default 0,
  cost_usd numeric(10,6) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_usage_user_time on public.ai_usage(user_id, created_at desc);

-- ---------- 8. Utility triggers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists progress_set_updated_at on public.user_progress;
create trigger progress_set_updated_at before update on public.user_progress
  for each row execute function public.set_updated_at();
drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ---------- 9. Row-level security ----------
alter table public.profiles enable row level security;
alter table public.user_languages enable row level security;
alter table public.stories enable row level security;
alter table public.podcasts enable row level security;
alter table public.movie_clips enable row level security;
alter table public.lessons enable row level security;
alter table public.vocabulary enable row level security;
alter table public.user_progress enable row level security;
alter table public.notes enable row level security;
alter table public.placement_attempts enable row level security;
alter table public.certificates enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.languages enable row level security;

-- Profiles: users can read their own row. Sensitive fields such as plan are
-- changed only by trusted server code (service role).
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);

-- Personal tables: each authenticated user manages only their own rows.
drop policy if exists "user_languages_own" on public.user_languages;
create policy "user_languages_own" on public.user_languages for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "vocabulary_own" on public.vocabulary;
create policy "vocabulary_own" on public.vocabulary for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "progress_own" on public.user_progress;
create policy "progress_own" on public.user_progress for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "notes_own" on public.notes;
create policy "notes_own" on public.notes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "attempts_own" on public.placement_attempts;
create policy "attempts_own" on public.placement_attempts for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Read-only billing/certificate rows for their owner. Only the server writes.
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions for select using (auth.uid() = user_id);
drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own" on public.ai_usage for select using (auth.uid() = user_id);
drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own" on public.certificates for select using (auth.uid() = user_id);
drop policy if exists "certificates_public_verify" on public.certificates;
create policy "certificates_public_verify" on public.certificates for select using (is_public = true);

-- Public catalogue: readable by anyone, including signed-out visitors.
drop policy if exists "languages_read" on public.languages;
create policy "languages_read" on public.languages for select using (true);
drop policy if exists "stories_read_published" on public.stories;
create policy "stories_read_published" on public.stories for select using (is_published = true);
drop policy if exists "podcasts_read_published" on public.podcasts;
create policy "podcasts_read_published" on public.podcasts for select using (is_published = true);
drop policy if exists "clips_read_published" on public.movie_clips;
create policy "clips_read_published" on public.movie_clips for select using (is_published = true);
drop policy if exists "lessons_read_published" on public.lessons;
create policy "lessons_read_published" on public.lessons for select using (is_published = true);

-- ============================================================
--  Notes for production hardening (not yet implemented in API):
--  · Auth + per-plan quotas before enabling live AI keys.
--  · Persist Stripe subscription state from verified webhook events.
--  · Rate-limit per authenticated user; add moderation and logging.
--  · Only publish media you have the right to distribute.
-- ============================================================
