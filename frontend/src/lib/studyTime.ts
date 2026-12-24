import { supabase } from '@/lib/supabase';

interface StudyTarget {
  userId: string;
  languageCode: string;
  contentType: string;
  contentId: string;
}

/** A visit shorter than this is treated as a glance, not study time. */
const MIN_FLUSH_SECONDS = 15;

/**
 * Records real time spent on a study surface.
 *
 * Only counts while the tab is visible, and flushes when the learner leaves the
 * page or hides the tab. Time lands in user_progress.time_spent_seconds and, in
 * whole minutes, in user_languages.minutes_studied — the number the Languages
 * page shows as "minutes studied", which nothing used to write.
 *
 * Never throws: a failed write must not interrupt studying.
 */
export function trackStudyTime(target: StudyTarget): () => void {
  let seconds = 0;
  let last = Date.now();
  let stopped = false;

  const tick = () => {
    const now = Date.now();
    if (document.visibilityState === 'visible') seconds += (now - last) / 1000;
    last = now;
  };

  const flush = () => {
    tick();
    const gained = Math.floor(seconds);
    seconds -= gained;
    if (gained < MIN_FLUSH_SECONDS) return;

    void (async () => {
      try {
        const { data: progressRow } = await supabase
          .from('user_progress')
          .select('time_spent_seconds')
          .eq('user_id', target.userId)
          .eq('content_type', target.contentType)
          .eq('content_id', target.contentId)
          .maybeSingle();

        await supabase.from('user_progress').upsert(
          {
            user_id: target.userId,
            content_type: target.contentType,
            content_id: target.contentId,
            time_spent_seconds: (Number(progressRow?.time_spent_seconds) || 0) + gained,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,content_type,content_id' },
        );

        const wholeMinutes = Math.floor(gained / 60);
        if (wholeMinutes > 0) {
          const { data: languageRow } = await supabase
            .from('user_languages')
            .select('minutes_studied')
            .eq('user_id', target.userId)
            .eq('language_code', target.languageCode)
            .maybeSingle();

          await supabase
            .from('user_languages')
            .update({ minutes_studied: (Number(languageRow?.minutes_studied) || 0) + wholeMinutes })
            .eq('user_id', target.userId)
            .eq('language_code', target.languageCode);
        }
      } catch {
        // Losing a few minutes of telemetry is better than blocking the lesson.
      }
    })();
  };

  const onHide = () => flush();

  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onHide);

  return () => {
    if (stopped) return;
    stopped = true;
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onHide);
    flush();
  };
}
