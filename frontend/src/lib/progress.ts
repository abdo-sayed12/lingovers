import type { CEFRLevel } from '@/types';

/**
 * How language progress is measured.
 *
 * Progress is the weighted share of everything a learner can complete in one
 * language: CEFR units, stories and podcasts. Items are weighted by the XP the
 * app already awards for finishing them, so the weighting comes from the
 * product's own effort scale rather than from a number invented here:
 *
 *   CEFR unit  20 XP  (cefr_units.xp_reward; the curriculum's main lesson)
 *   story      20 XP  (awarded on story completion)
 *   podcast    15 XP  (awarded on a correct listening quiz)
 *
 * Only units at or below the learner's current level count, because that is the
 * curriculum they are working through: finishing every unit of A0 has to read as
 * finished, exactly as the roadmap shows it.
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
  /** The learner's level in this language; units above it are not counted. */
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
  /** Per-track counts, so the number can be explained instead of asserted. */
  tracks: { units: Track; stories: Track; podcasts: Track };
}

export function computeLanguageProgress(input: ProgressInput): ProgressResult {
  const maxLevel = levelIndex(input.currentLevel);
  const units = input.units.filter((unit) => levelIndex(unit.level) <= maxLevel);
  const completed = new Set(input.completedIds);

  const unitWeight = (unit: UnitRef) => {
    const reward = Number(unit.xp_reward);
    return Number.isFinite(reward) && reward > 0 ? reward : PROGRESS_WEIGHTS.unit;
  };

  let totalWeight = 0;
  let doneWeight = 0;
  let completedItems = 0;

  for (const unit of units) {
    const weight = unitWeight(unit);
    totalWeight += weight;
    if (completed.has(unit.id)) {
      doneWeight += weight;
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
    tracks: {
      units: { done: units.filter((u) => completed.has(u.id)).length, total: units.length },
      stories: { done: input.storyIds.filter((id) => completed.has(id)).length, total: input.storyIds.length },
      podcasts: { done: input.podcastIds.filter((id) => completed.has(id)).length, total: input.podcastIds.length },
    },
  };
}
