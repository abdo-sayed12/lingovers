-- ============================================================
--  LingoVerse · 018 · New accounts start with no writing draft
--
--  handle_new_user, the trigger that runs on every signup, also inserted a
--  writing_drafts row: the title "The Future of Remote Work" and a sample
--  essay. So every new learner opened the writing lab and found an essay
--  they had not written, presented as their own draft. The writing screen
--  was never pre-filling it; the row was simply already there.
--
--  Two changes:
--    1. handle_new_user creates the profile and the first user_languages
--       row, and nothing else. The draft row is gone from it.
--    2. The drafts that trigger already wrote are removed, but only the
--       ones nobody has touched: the exact seeded title AND the exact
--       seeded essay. A row where the learner changed either one is left
--       alone, because that is their work now.
--
--  Re-runnable: the delete matches only those exact rows, and the function
--  replacement is idempotent.
--
--  ROLLBACK: see supabase/migrations/rollback/018_writing_draft_seed_rollback.sql
--  The deleted drafts cannot be restored by the rollback; they were sample
--  text, and a copy of the table exists in the logical backup taken before
--  the change.
-- ============================================================

begin;

-- ---------- 1. new accounts get no draft ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_lang text;
begin
  v_lang := coalesce(nullif(new.raw_user_meta_data->>'active_language', ''), 'en');
  if not exists (select 1 from public.languages where code = v_lang) then
    v_lang := 'en';
  end if;

  insert into public.profiles (id, email, name, active_language)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(coalesce(new.email, 'Learner'), '@', 1)),
    v_lang
  )
  on conflict (id) do nothing;

  insert into public.user_languages (user_id, language_code, level, progress, is_active)
  values (new.id, v_lang, 'A0', 0, true)
  on conflict (user_id, language_code) do nothing;

  return new;
end;
$function$;

-- ---------- 2. remove the drafts the old trigger wrote ----------
-- Exact match on both the title and the body, so a draft the learner has
-- edited in any way survives.
delete from public.writing_drafts
 where title = 'The Future of Remote Work'
   and content = 'In recent years, remote working has emerged as one of the most significant changes in global workforce culture. When discussing about the benefits of working from home, employees frequently mention greater flexibility and better work-life balance. Furthermore, working from home has a very big impact on daily routines.';

commit;
