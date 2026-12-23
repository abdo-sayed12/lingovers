import { supabase } from './supabase';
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

export async function recalculateLanguageProgress(userId: string, languageCode: string) {
  const [{ count: storyTotal }, { count: podcastTotal }, { data: stories }, { data: podcasts }, { data: progress }] =
    await Promise.all([
      supabase.from('stories').select('id', { count: 'exact', head: true }).eq('language_code', languageCode),
      supabase.from('podcasts').select('id', { count: 'exact', head: true }).eq('language_code', languageCode),
      supabase.from('stories').select('id').eq('language_code', languageCode),
      supabase.from('podcasts').select('id').eq('language_code', languageCode),
      supabase.from('user_progress').select('content_id, status').eq('user_id', userId).eq('status', 'completed'),
    ]);

  const validIds = new Set([...(stories || []).map((s: any) => s.id), ...(podcasts || []).map((p: any) => p.id)]);
  const completedCount = (progress || []).filter((p: any) => validIds.has(p.content_id)).length;
  const total = (storyTotal || 0) + (podcastTotal || 0);
  const pct = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;

  const { data: doneRows } = await supabase
    .from('user_progress')
    .select('content_id, status')
    .eq('user_id', userId)
    .eq('status', 'completed');

  const completedForLanguage = (doneRows || []).filter((p: any) => validIds.has(p.content_id)).length;

  await supabase
    .from('user_languages')
    .update({
      progress: pct,
      lessons_completed: completedForLanguage,
      last_active_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('language_code', languageCode);
}
