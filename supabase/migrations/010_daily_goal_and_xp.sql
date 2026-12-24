-- 010_daily_goal_and_xp.sql
--
-- Rebalances XP so a day of study means a session, not a tap.
--
-- XP is about 3 per minute of real study (see frontend/src/lib/xp.ts). A lesson
-- is the biggest single award, and a story is worth more than a podcast because
-- it takes longer. Before this, a unit was 20 XP and the default day was 50 XP,
-- so two activities closed the day, and the AI tutor paid 5 XP per message.
--
-- A day is now 120 XP, about 40 minutes: one lesson plus a reading, or a lesson
-- and two shorter activities.

update public.cefr_units
set xp_reward = case level
  when 'A0' then 40
  when 'A1' then 45
  when 'A2' then 50
  when 'B1' then 60
  when 'B2' then 65
  when 'C1' then 75
  else xp_reward
end;

alter table public.cefr_units alter column xp_reward set default 40;

-- Existing learners: raise the day to the new default, never lower it.
update public.profiles
set daily_goal_xp = 120
where daily_goal_xp < 120;

alter table public.profiles alter column daily_goal_xp set default 120;

-- Rollback: set profiles.daily_goal_xp back (50 default) and cefr_units.xp_reward
-- back to 20; the app then behaves as before. No history is rewritten.
