/**
 * XP policy: how much a finished activity is worth, and how much a day is.
 *
 * The scale is roughly 3 XP per minute of real study, estimated from how long
 * each activity actually takes:
 *
 *   CEFR unit         15 min lesson      xp_reward from the database (40-75)
 *   story reading     10 min             30
 *   listening quiz    10 min             25
 *   writing analysis  10 min             20
 *   speaking practice  5 min             20
 *   movie clip         3 min             15
 *   vocab review       5 min             15
 *   AI tutor reply     3 min each        10, first three replies of the day
 *   placement test    one-off            50
 *
 * A day is 120 XP, which is about 40 minutes of study: one full lesson plus a
 * reading, or a lesson plus two shorter activities. No single short activity
 * can take more than a sixth of the day, and one AI conversation cannot take
 * more than a quarter of it, so the bar measures a session rather than a tap.
 */

export const XP = {
  story: 30,
  listeningQuiz: 25,
  movieClip: 15,
  speakingPractice: 20,
  vocabReview: 15,
  writingAnalysis: 20,
  aiTutorReply: 10,
  placementTest: 50,
} as const;

/** AI tutor XP is awarded for this many replies per day, then stops. */
export const AI_TUTOR_XP_REPLIES = 3;

export const DEFAULT_DAILY_GOAL_XP = 120;

/** The daily goal for a learner who picked N minutes a day. */
export function dailyGoalForMinutes(minutes: number): number {
  const goal = Math.round(Number(minutes) * 3);
  if (!Number.isFinite(goal)) return DEFAULT_DAILY_GOAL_XP;
  return Math.min(500, Math.max(60, goal));
}
