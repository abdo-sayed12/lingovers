-- ============================================================
--  LingoVerse · 008 · Certificates of completion
--
--  One row per learner, per language, per level reached. A learner
--  who reaches a higher level later gets a new row; the earlier row
--  stays valid, which is why the unique key includes the level.
--
--  The signature column holds an HMAC-SHA256 over the canonical
--  string of (certificate id, user, language, level, issued_at).
--  The secret never leaves the server.
--
--  Safe to run on production data: it only creates objects.
--  Run it once in Supabase → SQL Editor.
-- ============================================================

begin;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_id text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  language_code text not null references public.languages(code),
  level text not null check (level in ('A0','A1','A2','B1','B2','C1')),
  holder_name text not null,
  progress_at_issue integer not null default 0 check (progress_at_issue between 0 and 100),
  issued_at timestamptz not null default now(),
  signature text not null,
  status text not null default 'valid' check (status in ('valid','revoked')),
  created_at timestamptz not null default now(),
  unique (user_id, language_code, level)
);

-- If an earlier draft of the schema already created this table, bring it up to
-- the shape the API expects instead of failing.
alter table public.certificates add column if not exists certificate_id text;
alter table public.certificates add column if not exists holder_name text;
alter table public.certificates add column if not exists progress_at_issue integer not null default 0;
alter table public.certificates add column if not exists signature text;
alter table public.certificates add column if not exists status text not null default 'valid';

create unique index if not exists idx_certificates_certificate_id
  on public.certificates (certificate_id);
create index if not exists idx_certificates_user on public.certificates (user_id, issued_at desc);
create index if not exists idx_certificates_lookup on public.certificates (certificate_id);

alter table public.certificates enable row level security;

-- The learner can read their own rows. Nothing else is exposed to the browser:
-- issuing and public verification both go through the API, which uses the
-- service role and never returns the holder's email or user id.
drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own" on public.certificates
  for select using (auth.uid() = user_id);

commit;

-- ============================================================
--  Rollback:
--    drop policy if exists "certificates_select_own" on public.certificates;
--    drop index if exists public.idx_certificates_lookup;
--    drop index if exists public.idx_certificates_certificate_id;
--    drop index if exists public.idx_certificates_user;
--    drop table if exists public.certificates;
-- ============================================================
