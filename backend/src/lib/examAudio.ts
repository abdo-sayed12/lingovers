/**
 * Exam listening audio, generated once when the exam is created.
 *
 * The exam workspace used to synthesise a listening clip the moment the learner
 * pressed play, through POST /api/tts. That request waits on the Edge neural
 * endpoint (a WebSocket turn, several seconds) and can fail outright, which is
 * why the button spun and then stayed silent.
 *
 * Now the audio for every listening item is produced here, inside
 * /api/ai/exam/generate, and stored in the public `audio` bucket (created by
 * migration 029). The exam payload carries the public URL per listening item, so
 * pressing play is a plain fetch of a file that already exists. The object path
 * is derived from the same cache key the TTS engine uses, so an identical
 * script is only ever synthesised once.
 *
 * Everything here is best effort: if storage is not configured or the engine is
 * down, the question keeps its script and the client falls back to the old
 * click-time path. Exam generation itself must never fail because of audio.
 */
import { speak, speechCacheKey } from './edgeTts.js';
import { adminSupabase } from './supabase.js';

/** Public bucket created by supabase/migrations/029_remove_content_gates_and_add_story_audio.sql */
const AUDIO_BUCKET = 'audio';
const EXAM_AUDIO_PREFIX = 'exam-audio';

/**
 * How long audio preparation may add to one exam request. Exam creation already
 * waits on the AI batches, so this stays small: a clip that does not make it
 * keeps the client fallback rather than risking the whole request.
 */
const DEFAULT_BUDGET_MS = 12_000;
/** Parallel syntheses: the Edge endpoint drops connections when hammered. */
const DEFAULT_CONCURRENCY = 5;
const PER_CLIP_TIMEOUT_MS = 12_000;

export interface ExamAudioQuestion {
  section: string;
  audioScript?: string;
  audioUrl?: string;
}

export interface ExamAudioPrep {
  /** Listening items that arrived without audio. */
  listening: number;
  /** Clips that already existed in storage and were linked again. */
  reused: number;
  /** Clips synthesised and stored during this request. */
  generated: number;
  /** Clips that could not be prepared; those keep the client fallback. */
  failed: number;
}

export function examAudioObjectPath(languageCode: string, cacheKey: string): string {
  const language =
    String(languageCode || 'en')
      .toLowerCase()
      .split(/[-_]/)[0]
      .replace(/[^a-z]/g, '') || 'en';
  return `${EXAM_AUDIO_PREFIX}/${language}/${cacheKey}.mp3`;
}

function publicUrlFor(path: string): string {
  return adminSupabase!.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function objectExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureBucket(): Promise<void> {
  if (!adminSupabase) return;
  // Idempotent: an existing bucket answers with an "already exists" error that
  // simply means the migration ran.
  await adminSupabase.storage.createBucket(AUDIO_BUCKET, {
    public: true,
    fileSizeLimit: 10 * 1024 * 1024,
    allowedMimeTypes: ['audio/mpeg', 'audio/mp3'],
  });
}

async function storeClip(path: string, audio: Buffer): Promise<string | null> {
  if (!adminSupabase) return null;
  const upload = () =>
    adminSupabase!.storage.from(AUDIO_BUCKET).upload(path, audio, {
      contentType: 'audio/mpeg',
      cacheControl: '31536000',
      upsert: true,
    });
  let { error } = await upload();
  if (error && /bucket/i.test(error.message || '')) {
    await ensureBucket();
    ({ error } = await upload());
  }
  if (error) {
    console.warn('[exam-audio] upload failed:', error.message);
    return null;
  }
  return publicUrlFor(path);
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

/**
 * Make sure every listening question in `questions` carries an `audioUrl` that
 * already plays. Mutates the questions in place and returns what happened.
 */
export async function prepareExamListeningAudio(
  questions: ExamAudioQuestion[],
  languageCode: string,
  options: { budgetMs?: number; concurrency?: number } = {},
): Promise<ExamAudioPrep> {
  const summary: ExamAudioPrep = { listening: 0, reused: 0, generated: 0, failed: 0 };
  if (!adminSupabase) return summary;

  const pending = questions.filter(
    (q) => q.section === 'listening' && !q.audioUrl && String(q.audioScript || '').trim(),
  );
  summary.listening = pending.length;
  if (pending.length === 0) return summary;

  // One clip per distinct script: questions that share a script share a file.
  const clips = new Map<string, { path: string; text: string; targets: ExamAudioQuestion[] }>();
  for (const question of pending) {
    const text = String(question.audioScript || '').trim();
    let cacheKey: string;
    try {
      cacheKey = speechCacheKey({ text, languageCode, lesson: true });
    } catch (error: any) {
      console.warn('[exam-audio] no voice for', languageCode, '-', error?.message);
      summary.failed += 1;
      continue;
    }
    const path = examAudioObjectPath(languageCode, cacheKey);
    const existing = clips.get(path);
    if (existing) existing.targets.push(question);
    else clips.set(path, { path, text, targets: [question] });
  }

  const deadline = Date.now() + (options.budgetMs ?? DEFAULT_BUDGET_MS);

  await mapWithConcurrency([...clips.values()], options.concurrency ?? DEFAULT_CONCURRENCY, async (clip) => {
    if (Date.now() > deadline) {
      summary.failed += clip.targets.length;
      return;
    }
    const url = publicUrlFor(clip.path);
    if (await objectExists(url)) {
      for (const question of clip.targets) question.audioUrl = url;
      summary.reused += clip.targets.length;
      return;
    }
    try {
      const result = await speak({
        text: clip.text,
        languageCode,
        lesson: true,
        timeoutMs: PER_CLIP_TIMEOUT_MS,
      });
      if (!result.audio.length) throw new Error('engine returned no audio');
      const stored = await storeClip(clip.path, result.audio);
      if (!stored) throw new Error('storage rejected the clip');
      for (const question of clip.targets) question.audioUrl = stored;
      summary.generated += clip.targets.length;
    } catch (error: any) {
      console.warn('[exam-audio] clip skipped:', error?.message);
      summary.failed += clip.targets.length;
    }
  });

  return summary;
}
