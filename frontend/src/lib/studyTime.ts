import { supabase } from '@/lib/supabase';

interface StudyTarget {
  userId: string;
  languageCode: string;
  contentType: string;
  contentId: string;
}

/** A visit shorter than this is treated as a glance, not study time. */
const MIN_FLUSH_SECONDS = 15;
/** Flush while the learner stays on the page, so a long session is never lost. */
const HEARTBEAT_MS = 30_000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * user_progress.content_type is a checked column (migration 013): a writing or
 * speaking session is practice, which the schema files under 'lesson'.
 */
const CONTENT_TYPE_FOR: Record<string, 'story' | 'podcast' | 'clip' | 'lesson'> = {
  story: 'story',
  podcast: 'podcast',
  clip: 'clip',
  lesson: 'lesson',
  writing: 'lesson',
  speaking: 'lesson',
};

/**
 * user_progress.content_id is a uuid, so a surface without a row of its own
 * (the writing lab, the speaking lab) gets one stable id and always lands in
 * the same row instead of failing the insert.
 */
function stableUuid(seed: string): string {
  let h1 = 0x811c9dc5, h2 = 0x1b873593, h3 = 0x85ebca6b, h4 = 0xc2b2ae35;
  for (let i = 0; i < seed.length; i += 1) {
    const c = seed.charCodeAt(i);
    h1 = (Math.imul(h1 ^ c, 0x01000193)) >>> 0;
    h2 = (Math.imul(h2 + c * (i + 7), 0x01000193)) >>> 0;
    h3 = (Math.imul(h3 ^ (c << (i % 16)), 0x85ebca6b)) >>> 0;
    h4 = (Math.imul(h4 + (c ^ (h1 >>> 8)), 0xc2b2ae35)) >>> 0;
  }
  const hex = (n: number) => n.toString(16).padStart(8, '0');
  const raw = hex(h1) + hex(h2) + hex(h3) + hex(h4);
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-4${raw.slice(13, 16)}-a${raw.slice(17, 20)}-${raw.slice(20, 32)}`;
}

/**
 * Records real time spent on a study surface.
 *
 * Only counts while the tab is visible, and flushes on a 30s heartbeat, when
 * the learner leaves the page, and when the tab is hidden or closed. Time lands
 * in user_progress.time_spent_seconds and, in whole minutes, in
 * user_languages.minutes_studied — the number the Languages page shows as
 * "minutes studied".
 *
 * Never throws: a failed write must not interrupt studying, but it is logged so
 * a silent failure cannot hide again.
 */
export function trackStudyTime(target: StudyTarget): () => void {
  const contentType = CONTENT_TYPE_FOR[target.contentType] || 'lesson';
  const contentId = UUID_RE.test(target.contentId)
    ? target.contentId
    : stableUuid(`${target.userId}:${target.contentType}:${target.contentId}`);

  let seconds = 0;
  let minuteCarry = 0;
  let last = Date.now();
  let stopped = false;

  const tick = () => {
    const now = Date.now();
    if (document.visibilityState === 'visible') seconds += (now - last) / 1000;
    last = now;
  };

  const write = async (gained: number) => {
    try {
      const { data: existing, error: readError } = await supabase
        .from('user_progress')
        .select('id, time_spent_seconds')
        .eq('user_id', target.userId)
        .eq('content_type', contentType)
        .eq('content_id', contentId)
        .maybeSingle();
      if (readError) console.warn('[studyTime] progress read failed:', readError.message);

      const total = (Number(existing?.time_spent_seconds) || 0) + gained;
      const writeError = existing
        ? (
            await supabase
              .from('user_progress')
              .update({ time_spent_seconds: total, updated_at: new Date().toISOString() })
              .eq('id', existing.id)
          ).error
        : (
            await supabase.from('user_progress').insert({
              user_id: target.userId,
              content_type: contentType,
              content_id: contentId,
              status: 'in_progress',
              progress_pct: 0,
              time_spent_seconds: gained,
            })
          ).error;
      if (writeError) console.warn('[studyTime] progress write failed:', writeError.message);

      minuteCarry += gained;
      const wholeMinutes = Math.floor(minuteCarry / 60);
      if (wholeMinutes > 0) {
        minuteCarry -= wholeMinutes * 60;
        const { data: languageRow, error: languageReadError } = await supabase
          .from('user_languages')
          .select('minutes_studied')
          .eq('user_id', target.userId)
          .eq('language_code', target.languageCode)
          .maybeSingle();
        if (languageReadError) console.warn('[studyTime] language read failed:', languageReadError.message);

        const { error: languageWriteError } = await supabase
          .from('user_languages')
          .update({ minutes_studied: (Number(languageRow?.minutes_studied) || 0) + wholeMinutes })
          .eq('user_id', target.userId)
          .eq('language_code', target.languageCode);
        if (languageWriteError) console.warn('[studyTime] language write failed:', languageWriteError.message);
      }
    } catch (cause) {
      console.warn('[studyTime] flush threw:', cause);
    }
  };

  const flush = () => {
    tick();
    const gained = Math.floor(seconds);
    if (gained < MIN_FLUSH_SECONDS) return;
    seconds -= gained;
    void write(gained);
  };

  const heartbeat = setInterval(() => {
    if (!stopped) flush();
  }, HEARTBEAT_MS);

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') flush();
    else last = Date.now();
  };

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flush);

  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(heartbeat);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', flush);
    flush();
  };
}
