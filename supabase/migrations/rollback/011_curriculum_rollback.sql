-- ============================================================
--  Rollback for 011_curriculum.sql
--
--  Run this only if the curriculum has to come out of the database.
--  It removes the three curriculum tables, the coverage view and the
--  two catalogue rows 009 added.  Seeded content_items rows are
--  removed separately (they are new slugs, nothing references them).
--
--  What it cannot do: restore anything, because 011 never changed or
--  dropped an existing column.  User progress rows key content by
--  uuid and are untouched.
--
--  Order matters: the view depends on the tables, and the two child
--  tables depend on curriculum_units.
-- ============================================================

begin;

drop view if exists public.curriculum_overview;
drop table if exists public.curriculum_exercises;
drop table if exists public.curriculum_vocab;
drop table if exists public.curriculum_units;

-- Remove the seeded curriculum content, including the unit texts.
delete from public.content_items where slug like 'cv1-%';

-- The language rows stay: content_items from 007 already used 'pt' and 'ko',
-- so deleting them would break that migration's foreign keys.
commit;
