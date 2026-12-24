import { supabase } from './supabase';
import { computeLanguageProgress, type UnitRef } from './progress';
import type { CEFRLevel } from '@/types';

const LEVEL_ORDER: CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];

export function levelIndex(level: string): number {
  return Math.max(0, LEVEL_ORDER.indexOf(level as CEFRLevel));
}

/**
 * Every activity is written against one language, so XP and streaks stay
 * independent per language. `languageCode` should be the language the
 * content itself belongs to, not necessarily the active one.
 */
export async function recordActivity(action: string, xp: number, detail?: string, languageCode?: string) {
  const { error } = await supabase.rpc('record_learning_activity', {
    p_action: action,
    p_xp: xp,
    p_detail: detail || null,
    p_language_code: languageCode || null,
  });
  if (error && languageCode) {
    // Database without migration 005 yet: record the XP without the language
    // key rather than lose the learner's progress.
    await supabase.rpc('record_learning_activity', {
      p_action: action,
      p_xp: xp,
      p_detail: detail || null,
    });
  }
}

export async function bumpSkill(
  userId: string,
  languageCode: string,
  level: CEFRLevel,
  skill: 'reading' | 'writing' | 'speaking' | 'listening',
  delta: number,
) {
  const { data: existing } = await supabase
    .from('user_skills')
    .select('score')
    .eq('user_id', userId)
    .eq('language_code', languageCode)
    .eq('level', level)
    .eq('skill', skill)
    .maybeSingle();

  const nextScore = Math.min(100, (existing?.score || 0) + delta);
  await supabase.from('user_skills').upsert(
    {
      user_id: userId,
      language_code: languageCode,
      level,
      skill,
      score: nextScore,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,language_code,level,skill' },
  );
}

/**
 * Recomputes a language's progress from everything the learner has completed in
 * it: CEFR units, stories and podcasts, weighted by effort (see lib/progress.ts).
 * Called after any completion so the certificate bar and the roadmap agree.
 */
export async function recalculateLanguageProgress(userId: string, languageCode: string) {
  const [{ data: languageRow }, { data: units }, { data: stories }, { data: podcasts }, { data: progress }] =
    await Promise.all([
      supabase
        .from('user_languages')
        .select('level')
        .eq('user_id', userId)
        .eq('language_code', languageCode)
        .maybeSingle(),
      // Units belong to a language (migration 013): a learner's progress in one
      // language must never be measured against another language's curriculum.
      supabase.from('cefr_units').select('id, level, xp_reward').eq('language_code', languageCode),
      supabase.from('stories').select('id, level').eq('language_code', languageCode),
      supabase.from('podcasts').select('id, level').eq('language_code', languageCode),
      supabase
        .from('user_progress')
        .select('content_id, status, language_code')
        .eq('user_id', userId)
        .eq('status', 'completed'),
    ]);

  // Rows written before progress carried a language are attributed to this one,
  // which is what the migration did for them as well.
  const completedIds = (progress || [])
    .filter((row: any) => !row.language_code || row.language_code === languageCode)
    .map((row: any) => row.content_id);

  const result = computeLanguageProgress({
    units: (units || []) as UnitRef[],
    stories: (stories || []) as UnitRef[],
    podcasts: (podcasts || []) as UnitRef[],
    completedIds,
    currentLevel: languageRow?.level || 'A0',
  });

  // The stored number is written by the SQL function, so the app and the
  // database cannot drift apart on the formula. The value computed above is
  // what the UI shows immediately; this is what everyone else reads.
  const { data: stored } = await supabase.rpc('recalculate_language_progress', {
    p_user: userId,
    p_language: languageCode,
  });

  return { ...result, percent: typeof stored === 'number' ? stored : result.percent };
}

/**
 * The same measurement, without writing anything: used where the UI has to
 * explain why a language is not at the threshold yet.
 */
export async function loadLanguageProgress(userId: string, languageCode: string) {
  const [{ data: languageRow }, { data: units }, { data: stories }, { data: podcasts }] = await Promise.all([
    supabase.from('user_languages').select('level').eq('user_id', userId).eq('language_code', languageCode).maybeSingle(),
    // Units belong to a language (migration 013): a learner's progress in one
    // language must never be measured against another language's curriculum.
    supabase.from('cefr_units').select('id, level, xp_reward').eq('language_code', languageCode),
    supabase.from('stories').select('id, level').eq('language_code', languageCode),
    supabase.from('podcasts').select('id, level').eq('language_code', languageCode),
  ]);

  // user_progress.language_code only exists once migration 005 is applied, so a
  // database that predates it must still produce a breakdown instead of a
  // silent zero: retry without the column, and report a real failure upward.
  let progress: any[] | null = null;
  const scoped = await supabase
    .from('user_progress')
    .select('content_id, status, language_code')
    .eq('user_id', userId)
    .eq('status', 'completed');
  if (scoped.error) {
    const unscoped = await supabase
      .from('user_progress')
      .select('content_id, status')
      .eq('user_id', userId)
      .eq('status', 'completed');
    if (unscoped.error) throw new Error('progress_unavailable');
    progress = unscoped.data;
  } else {
    progress = scoped.data;
  }

  const completedIds = (progress || [])
    .filter((row: any) => !row.language_code || row.language_code === languageCode)
    .map((row: any) => row.content_id);

  return computeLanguageProgress({
    units: (units || []) as UnitRef[],
    stories: (stories || []) as UnitRef[],
    podcasts: (podcasts || []) as UnitRef[],
    completedIds,
    currentLevel: languageRow?.level || 'A0',
  });
}
