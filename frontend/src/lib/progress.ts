import type { CEFRLevel } from '@/types';

/**
 * How language progress is measured.
 *
 * Progress is the weighted share of one level's curriculum in one language:
 * the level's CEFR units, plus the stories and podcasts of that language.
 *
 * Weights are fixed, not read from XP, because this is a completion measure and
 * XP is a daily-effort measure that moves independently (see lib/xp.ts):
 *
 *   CEFR unit  20  (the curriculum's main lesson)
 *   story      20  (one focused reading session)
 *   podcast    15  (a lighter listen, but still counts)
 *
 * Scope: the level the learner is working through. That is the highest level in
 * which they have completed at least one unit, never above the level stored on
 * their profile. Measuring only that level means finishing a level's units plus
 * its reading and listening crosses the certificate threshold (60 + 120 out of
 * 60 + 120 + 45 is 80% for a learner who has done A0 and all six English
 * stories), while units of levels they have moved past neither inflate nor
 * dilute the number, and the roadmap's "3 of 3 units in this level" is the same
 * thing the bar measures.
 */

export const PROGRESS_WEIGHTS = {
  unit: 20,
  story: 20,
  podcast: 15,
} as const;

const LEVEL_ORDER: CEFRLevel[] = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'];

export function levelIndex(level: string | null | undefined): number {
  const index = LEVEL_ORDER.indexOf(String(level || '').toUpperCase() as CEFRLevel);
  return index < 0 ? 0 : index;
}

export interface UnitRef {
  id: string;
  level: string;
  xp_reward?: number | null;
}

export interface ProgressInput {
  units: UnitRef[];
  storyIds: string[];
  podcastIds: string[];
  /** ids of completed user_progress rows for this language. */
  completedIds: Iterable<string>;
  /** The learner's level in this language; the scope never goes above it. */
  currentLevel: string;
}

export interface Track {
  done: number;
  total: number;
}

export interface ProgressResult {
  percent: number;
  completedItems: number;
  totalItems: number;
  doneWeight: number;
  totalWeight: number;
  /** Level whose curriculum is being measured. */
  scopeLevel: string;
  /** Per-track counts, so the number can be explained instead of asserted. */
  tracks: { units: Track; stories: Track; podcasts: Track };
}

/**
 * The level whose curriculum the learner is working through: the highest level
 * in which they have completed a unit, capped at their stored level. Falls back
 * to the stored level when they have not completed a unit yet.
 */
export function scopeLevelFor(input: ProgressInput): string {
  const completed = new Set(input.completedIds);
  const maxLevel = levelIndex(input.currentLevel);
  let highest = -1;
  for (const unit of input.units) {
    const index = levelIndex(unit.level);
    if (index <= maxLevel && index > highest && completed.has(unit.id)) highest = index;
  }
  return LEVEL_ORDER[highest >= 0 ? highest : maxLevel] || 'A0';
}

export function computeLanguageProgress(input: ProgressInput): ProgressResult {
  const completed = new Set(input.completedIds);
  const scopeLevel = scopeLevelFor(input);
  const scopeIndex = levelIndex(scopeLevel);
  const units = input.units.filter((unit) => levelIndex(unit.level) === scopeIndex);

  let totalWeight = 0;
  let doneWeight = 0;
  let completedItems = 0;

  for (const unit of units) {
    totalWeight += PROGRESS_WEIGHTS.unit;
    if (completed.has(unit.id)) {
      doneWeight += PROGRESS_WEIGHTS.unit;
      completedItems += 1;
    }
  }
  for (const id of input.storyIds) {
    totalWeight += PROGRESS_WEIGHTS.story;
    if (completed.has(id)) {
      doneWeight += PROGRESS_WEIGHTS.story;
      completedItems += 1;
    }
  }
  for (const id of input.podcastIds) {
    totalWeight += PROGRESS_WEIGHTS.podcast;
    if (completed.has(id)) {
      doneWeight += PROGRESS_WEIGHTS.podcast;
      completedItems += 1;
    }
  }

  const percent = totalWeight > 0 ? Math.min(100, Math.round((doneWeight / totalWeight) * 100)) : 0;

  return {
    percent,
    completedItems,
    totalItems: units.length + input.storyIds.length + input.podcastIds.length,
    doneWeight,
    totalWeight,
    scopeLevel,
    tracks: {
      units: { done: units.filter((u) => completed.has(u.id)).length, total: units.length },
      stories: { done: input.storyIds.filter((id) => completed.has(id)).length, total: input.storyIds.length },
      podcasts: { done: input.podcastIds.filter((id) => completed.has(id)).length, total: input.podcastIds.length },
    },
  };
}
