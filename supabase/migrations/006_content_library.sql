-- ============================================================
--  LingoVerse · 006 · Scalable content library
--
--  One table describes every reusable piece of learning material
--  with four keys that never change shape:
--      language_code · cefr_level · category · the item (body jsonb)
--
--  Growing a library is therefore an INSERT, never a schema change.
--  Every row must carry its real source and licence, enforced by
--  CHECK constraints so an unsourced item cannot be published.
-- ============================================================

begin;

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  language_code text not null references public.languages(code),
  cefr_level text not null check (cefr_level in ('A0','A1','A2','B1','B2','C1')),
  category text not null check (category in ('reading','dialogue','listening','writing_topic','conversation_topic')),
  title text not null,
  summary text,
  body jsonb not null default '{}'::jsonb,
  word_count integer,
  est_minutes integer,
  tags text[] not null default '{}',
  source_type text not null check (source_type in ('original','public_domain','open_license')),
  source_title text not null,
  source_author text,
  source_url text,
  license text not null,
  license_url text,
  is_adapted boolean not null default false,
  adaptation_note text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An item with no licence, or an adapted item with no explanation, cannot
  -- be published. This is the guarantee the content rules rely on.
  constraint content_items_licence_required check (
    is_published = false
    or (length(trim(license)) > 0 and length(trim(source_title)) > 0)
  ),
  constraint content_items_adaptation_documented check (
    is_adapted = false or (adaptation_note is not null and length(trim(adaptation_note)) > 0)
  )
);

create index if not exists idx_content_items_lookup
  on public.content_items (language_code, cefr_level, category, is_published);
create index if not exists idx_content_items_category
  on public.content_items (category, language_code);

drop trigger if exists content_items_set_updated_at on public.content_items;
create trigger content_items_set_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();

alter table public.content_items enable row level security;

drop policy if exists "content_items_read_published" on public.content_items;
create policy "content_items_read_published" on public.content_items
  for select using (is_published = true);

-- Reading texts and podcasts already have a home in the app. Give them the
-- same provenance fields so every library item states where it comes from.
alter table public.stories
  add column if not exists source_type text,
  add column if not exists source_title text,
  add column if not exists source_author text,
  add column if not exists source_url text,
  add column if not exists license text,
  add column if not exists license_url text,
  add column if not exists is_adapted boolean default false,
  add column if not exists adaptation_note text;

alter table public.podcasts
  add column if not exists source_type text,
  add column if not exists source_title text,
  add column if not exists source_author text,
  add column if not exists source_url text,
  add column if not exists license text,
  add column if not exists license_url text,
  add column if not exists is_adapted boolean default false,
  add column if not exists adaptation_note text;

commit;

-- Handy view for auditing coverage per language and category:
--   select language_code, category, count(*) filter (where is_published) as published
--     from public.content_items group by 1, 2 order by 1, 2;
