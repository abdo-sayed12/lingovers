import { supabase } from './supabase';
import { bumpSkill, recalculateLanguageProgress, recordActivity } from './learning';
import type { CEFRLevel } from '@/types';

/**
 * A lesson is one unit's exercise bank, played in order.
 *
 * The exercises already exist (migration 012): multiple choice, fill in the
 * blank, sentence building and listening. This module loads them, checks an
 * answer, and writes the completion - nothing here invents content, and the
 * completion it writes is the same one the roadmap button used to write.
 */

export type ExerciseKind = 'multiple_choice' | 'fill_blank' | 'listening' | 'sentence_build';

export interface LessonExercise {
  id: string;
  kind: ExerciseKind;
  /** UI instruction key: choose_meaning, choose_word, fill_blank, type_what_you_hear, build_sentence. */
  instruction: string;
  prompt: string;
  answer: string;
  options: string[];
  payload: Record<string, unknown>;
  /** A licensed Tatoeba recording for this sentence, when one exists. */
  audio_url?: string | null;
}

export interface LessonUnit {
  id: string;
  /** The curriculum unit that owns this roadmap unit's exercises. */
  curriculum_slug: string;
  language_code: string;
  level: CEFRLevel;
  unit_number: number;
  title: string;
  can_do: string;
  xp_reward: number;
}

export interface Lesson {
  unit: LessonUnit;
  exercises: LessonExercise[];
  alreadyCompleted: boolean;
}

/** Recognition first, production after, listening last: a session that builds. */
const KIND_ORDER: Record<ExerciseKind, number> = {
  multiple_choice: 0,
  fill_blank: 1,
  sentence_build: 2,
  listening: 3,
};

export async function loadLesson(unitId: string, userId?: string): Promise<Lesson> {
  const { data: unitRow, error: unitError } = await supabase
    .from('cefr_units')
    .select('id, curriculum_slug, language_code, level, unit_number, title, can_do, xp_reward')
    .eq('id', unitId)
    .maybeSingle();
  if (unitError) throw unitError;
  if (!unitRow) throw new Error('unit-not-found');

  // The exercises belong to the curriculum unit the roadmap unit points at
  // (cefr_units.curriculum_slug -> curriculum_units.slug), not to the roadmap
  // unit's own id.
  const { data: contentUnit, error: contentError } = await supabase
    .from('curriculum_units')
    .select('id')
    .eq('slug', unitRow.curriculum_slug)
    .maybeSingle();
  if (contentError) throw contentError;

  const { data: rows, error: exerciseError } = contentUnit
    ? await supabase
        .from('curriculum_exercises')
        .select('id, kind, instruction, prompt, answer, options, payload, audio_url, created_at')
        .eq('unit_id', contentUnit.id)
    : { data: [], error: null };
  if (exerciseError) throw exerciseError;

  const exercises = ((rows || []) as (LessonExercise & { created_at?: string })[])
    .slice()
    .sort((a, b) => {
      const kind = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
      if (kind !== 0) return kind;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    })
    .map((row) => ({
      id: row.id,
      kind: row.kind,
      instruction: row.instruction,
      prompt: row.prompt || '',
      answer: row.answer,
      options: Array.isArray(row.options) ? row.options : [],
      payload: (row.payload || {}) as Record<string, unknown>,
      audio_url: (row as { audio_url?: string | null }).audio_url || null,
    }));

  let alreadyCompleted = false;
  if (userId) {
    const { data: progress } = await supabase
      .from('user_progress')
      .select('status')
      .eq('user_id', userId)
      .eq('content_type', 'unit')
      .eq('content_id', unitId)
      .maybeSingle();
    alreadyCompleted = progress?.status === 'completed';
  }

  return { unit: unitRow as LessonUnit, exercises, alreadyCompleted };
}

/**
 * Answers are compared the way a learner types them: case, accents, punctuation
 * and spacing must not decide whether they were right. Arabic diacritics and
 * Arabic letter variants are folded too, so أ / ا and ة / ه do not fail a correct
 * answer.
 */
export function normaliseAnswer(value: string): string {
  return (value || '')
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isCorrect(exercise: LessonExercise, given: string | string[]): boolean {
  const attempt = Array.isArray(given) ? given.join(' ') : given;
  const expected = exercise.answer;
  if (normaliseAnswer(attempt) === normaliseAnswer(expected)) return true;
  // A sentence built from the shipped pieces must match piece for piece, which
  // catches a correct set of words in the wrong order.
  if (exercise.kind === 'sentence_build' && Array.isArray(given)) {
    return given.length === exercise.options.length && given.join(' ') === expected;
  }
  return false;
}

/**
 * One short line the learner reads after answering. Wiktionary glosses can run
 * to several senses, so the line keeps the first sense and stays short enough
 * to read on a phone.
 */
export function firstSense(text: string): string {
  const cut = String(text || '').split(/[;؛]|\s\|\s/)[0].trim();
  return cut.length > 80 ? `${cut.slice(0, 77).trimEnd()}…` : cut;
}

export function explain(exercise: LessonExercise): string {
  const payload = exercise.payload || {};
  if (exercise.kind === 'multiple_choice') {
    const pos = typeof payload.pos === 'string' ? payload.pos : '';
    const ipa = typeof payload.ipa === 'string' ? payload.ipa : '';
    const pair = `${exercise.prompt} → ${firstSense(exercise.answer)}`;
    return [pair, [pos, ipa].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  }
  if (exercise.kind === 'fill_blank') {
    return typeof payload.hint === 'string' ? firstSense(payload.hint) : '';
  }
  return exercise.answer;
}

/**
 * What finishing the session writes. It is exactly what the roadmap button used
 * to write, so a unit can still only be completed by doing the unit.
 */
export async function completeUnit(
  userId: string,
  unit: LessonUnit,
  result: { correct: number; total: number },
): Promise<void> {
  const { error } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      content_type: 'unit',
      content_id: unit.id,
      status: 'completed',
      progress_pct: 100,
      score: result.total > 0 ? Math.round((result.correct / result.total) * 100) : 100,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,content_type,content_id' },
  );
  if (error) throw error;

  await recordActivity(
    'cefr_unit_completed',
    unit.xp_reward,
    `${unit.level} Unit ${unit.unit_number}: ${unit.title}`,
    unit.language_code,
  );
  await recalculateLanguageProgress(userId, unit.language_code);
  await bumpSkill(userId, unit.language_code, unit.level, 'reading', 6);
}
