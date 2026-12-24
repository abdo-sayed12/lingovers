-- ============================================================
--  Rollback for 018_writing_draft_seed.sql
--
--  Restores the previous handle_new_user, the one that also inserted the
--  sample writing draft for every new account. Running this brings the bug
--  back, so it exists only to undo the function change, not to re-create
--  the drafts that were deleted (those were sample text and are gone).
-- ============================================================

begin;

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

  insert into public.writing_drafts (user_id, title, content)
  values (
    new.id,
    'The Future of Remote Work',
    'In recent years, remote working has emerged as one of the most significant changes in global workforce culture. When discussing about the benefits of working from home, employees frequently mention greater flexibility and better work-life balance. Furthermore, working from home has a very big impact on daily routines.'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$function$;

commit;
