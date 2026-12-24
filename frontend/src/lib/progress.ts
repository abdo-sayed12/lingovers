import type { CEFRLevel } from '@/types';

/**
 * How language progress is measured.
 *
 * Progress is the weighted share of one level's curriculum in one language:
 * that level's CEFR units, that level's stories and that level's podcasts.
 * Everything is measured inside the scope level, so a bigger library never
 * lowers anyone's number and content at a level the learner has not reached
 * cannot move it.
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
  stories: UnitRef[];
  podcasts: UnitRef[];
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
  /** The level the headline number measures. */
  currentLevel: string;
  /** Every level's own percentage, in order. */
  levels: LevelProgress[];
}

/** One level, measured on its own: its units, its stories, its podcasts. */
export interface LevelProgress {
  level: string;
  percent: number;
  completedItems: number;
  totalItems: number;
  doneWeight: number;
  totalWeight: number;
  tracks: { units: Track; stories: Track; podcasts: Track };
  /** The level's own certificate is earned at 80% of that level. */
  certificate: boolean;
}

export const CERTIFICATE_THRESHOLD = 80;

function levelProgress(input: ProgressInput, level: string): LevelProgress {
  const completed = new Set(input.completedIds);
  const inLevel = (items: UnitRef[]) => items.filter((item) => levelIndex(item.level) === levelIndex(level));

  let totalWeight = 0;
  let doneWeight = 0;
  let completedItems = 0;

  const track = (items: UnitRef[], weight: number) => {
    let done = 0;
    for (const item of items) {
      totalWeight += weight;
      if (completed.has(item.id)) {
        doneWeight += weight;
        completedItems += 1;
        done += 1;
      }
    }
    return { done, total: items.length };
  };

  const units = track(inLevel(input.units), PROGRESS_WEIGHTS.unit);
  const stories = track(inLevel(input.stories), PROGRESS_WEIGHTS.story);
  const podcasts = track(inLevel(input.podcasts), PROGRESS_WEIGHTS.podcast);

  const percent = totalWeight > 0 ? Math.min(100, Math.round((doneWeight / totalWeight) * 100)) : 0;

  return {
    level,
    percent,
    completedItems,
    totalItems: units.total + stories.total + podcasts.total,
    doneWeight,
    totalWeight,
    tracks: { units, stories, podcasts },
    certificate: percent >= CERTIFICATE_THRESHOLD,
  };
}

/**
 * Progress is measured per level, always.
 *
 * 015 measured one level at a time but chose it as "the highest level where a
 * unit was completed", which moved in the wrong direction: starting A1 dropped
 * the learner's A0 number and put the A0 certificate out of reach. Here every
 * level keeps its own number forever, and the language's headline number is the
 * level the learner is working through - the lowest level not yet at the
 * certificate threshold, never above the level stored on their row.
 */
export function computeLanguageProgress(input: ProgressInput): ProgressResult {
  const levels = LEVEL_ORDER.map((level) => levelProgress(input, level));
  const storedIndex = levelIndex(input.currentLevel);
  let currentIndex = levels.findIndex((entry, index) => index <= storedIndex && entry.percent < CERTIFICATE_THRESHOLD);
  if (currentIndex < 0) currentIndex = storedIndex;
  const current = levels[currentIndex];

  return {
    percent: current.percent,
    completedItems: current.completedItems,
    totalItems: current.totalItems,
    doneWeight: current.doneWeight,
    totalWeight: current.totalWeight,
    /** The level the headline number measures (kept for callers written against 015). */
    scopeLevel: current.level,
    currentLevel: current.level,
    tracks: current.tracks,
    levels,
  };
}
