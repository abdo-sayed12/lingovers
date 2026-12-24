-- ============================================================
--  Rollback for 017_undocumented_app_tables.sql
--
--  This migration only creates objects. Dropping the four tables would
--  throw away the rows they hold, so only run this on a database where
--  they are empty or where losing them is intended.
--
--  On the live project these tables predate the migration and hold real
--  rows: do not run this there.
-- ============================================================

begin;

drop policy if exists "writing_feedback_own" on public.writing_feedback;
drop policy if exists "writing_drafts_own" on public.writing_drafts;
drop policy if exists "user_skills_own" on public.user_skills;
drop policy if exists "placement_questions_read" on public.placement_questions;

drop trigger if exists writing_drafts_set_updated_at on public.writing_drafts;

drop table if exists public.writing_feedback;
drop table if exists public.writing_drafts;
drop table if exists public.user_skills;
drop table if exists public.placement_questions;

commit;
