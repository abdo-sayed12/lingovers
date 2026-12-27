/**
 * Exam audio (listening clips + vocabulary pronunciation), pre-generated and
 * stored in Supabase Storage so pressing play NEVER synthesises on click.
 *
 * Uses Microsoft Edge's neural voice endpoint first (free, no key), with
 * Gemini 2.5 Flash TTS as a secondary free-tier neural fallback when Edge
 * drops connections from serverless IPs. Every clip is stored in the public
 * `audio` bucket under `exam-audio/<lang>/<cacheKey>.mp3` (or `.wav`) and
 * deduplicated by its deterministic speechCacheKey.
 *
 * Items that do not finish inside an initial pass are explicitly marked
 * `audioStatus: 'preparing'` so the UI keeps them preparing (not playable) and
 * backfills them via POST /api/ai/exam/:examId/prepare-audio, rather than
 * falling back to click-time synthesis.
 */
import { speak, speechCacheKey } from './edgeTts.js';
import { adminSupabase } from './supabase.js';

const AUDIO_BUCKET = 'audio';
const EXAM_AUDIO_PREFIX = 'exam-audio';

const DEFAULT_BUDGET_MS = 12_000;
const DEFAULT_CONCURRENCY = 4;
const PER_CLIP_TIMEOUT_MS = 9_000;

export type ExamAudioStatus = 'ready' | 'preparing' | 'failed';

export interface ExamAudioQuestion {
  id?: string;
  section: string;
  prompt?: string;
  audioScript?: string;
  audioUrl?: string;
  audioStatus?: ExamAudioStatus;
  audioError?: string;
}

export interface ExamAudioPrep {
  /** Listening items that arrived without audio. */
  listening: number;
  /** Vocabulary items that arrived without audio. */
  vocabulary: number;
  /** Clips that already existed in storage and were linked again. */
  reused: number;
  /** Clips synthesised and stored during this pass. */
  generated: number;
  /** Clips still waiting for background backfill (hit time budget). */
  pending: number;
  /** Clips that genuinely failed synthesis or storage. */
  failed: number;
}

export function examAudioObjectPath(languageCode: string, cacheKey: string, ext: 'mp3' | 'wav' = 'mp3'): string {
  const language =
    String(languageCode || 'en')
      .toLowerCase()
      .split(/[-_]/)[0]
      .replace(/[^a-z]/g, '') || 'en';
  return `${EXAM_AUDIO_PREFIX}/${language}/${cacheKey}.${ext}`;
}

/**
 * Extracts the speakable target text for a question:
 * - listening: `audioScript`
 * - vocabulary: quoted target word/phrase inside `prompt`, or the short prompt itself
 */
export function extractSpeakableText(question: ExamAudioQuestion): string | null {
  if (question.section === 'listening') {
    const script = String(question.audioScript || '').trim();
    return script || null;
  }
  if (question.section === 'vocabulary') {
    const explicit = String(question.audioScript || '').trim();
    if (explicit) return explicit;
    const prompt = String(question.prompt || '').trim();
    if (!prompt) return null;
    // Prefer a quoted target word/phrase e.g. What does "ephemeral" mean?
    const quoted = prompt.match(/["'«»“”‘’]([^"'«»“”‘’]{1,60})["'«»“”‘’]/);
    if (quoted && quoted[1].trim()) return quoted[1].trim();
    // Otherwise speak short vocabulary prompts directly (up to 120 chars)
    return prompt.slice(0, 120);
  }
  return null;
}

function publicUrlFor(path: string): string {
  return adminSupabase!.storage.from(AUDIO_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function objectExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(3500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureBucket(): Promise<void> {
  if (!adminSupabase) return;
  await adminSupabase.storage.createBucket(AUDIO_BUCKET, {
    public: true,
    fileSizeLimit: 10 * 1024 * 1024,
    allowedMimeTypes: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav'],
  });
}

async function storeClip(path: string, audio: Buffer, contentType: 'audio/mpeg' | 'audio/wav'): Promise<string | null> {
  if (!adminSupabase) return null;
  const upload = () =>
    adminSupabase!.storage.from(AUDIO_BUCKET).upload(path, audio, {
      contentType,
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

function pcm24kToWav(pcm: Buffer): Buffer {
  const header = Buffer.alloc(44);
  const sampleRate = 24000;
  const channels = 1;
  const bitsPerSample = 16;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * channels * bitsPerSample) / 8, 28);
  header.writeUInt16LE((channels * bitsPerSample) / 8, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function synthesizeGeminiFallback(text: string): Promise<Buffer | null> {
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!geminiKey) return null;
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          },
        }),
        signal: AbortSignal.timeout(PER_CLIP_TIMEOUT_MS),
      },
    );
    if (!resp.ok) return null;
    const data: any = await resp.json();
    const b64 = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) return null;
    return pcm24kToWav(Buffer.from(b64, 'base64'));
  } catch {
    return null;
  }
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
 * Prepares stored audio for listening AND vocabulary items in `questions`.
 * Mutates each item's `audioUrl`, `audioStatus`, and `audioError` in place.
 *
 * - Items that already have `audioUrl` are marked `audioStatus = 'ready'`.
 * - Items that miss `budgetMs` are marked `audioStatus = 'preparing'` (unless
 *   `markTimeoutAsFailed: true`, used on the final backfill retry).
 * - Items that genuinely fail synthesis/upload are marked `audioStatus = 'failed'`
 *   with a readable `audioError`.
 */
export async function prepareExamAudio(
  questions: ExamAudioQuestion[],
  languageCode: string,
  options: {
    budgetMs?: number;
    concurrency?: number;
    includeVocabulary?: boolean;
    markTimeoutAsFailed?: boolean;
  } = {},
): Promise<ExamAudioPrep> {
  const includeVocabulary = options.includeVocabulary ?? true;
  const summary: ExamAudioPrep = {
    listening: 0,
    vocabulary: 0,
    reused: 0,
    generated: 0,
    pending: 0,
    failed: 0,
  };

  // Mark already-stored clips as ready immediately
  for (const q of questions) {
    if (q.audioUrl) {
      q.audioStatus = 'ready';
      q.audioError = undefined;
    }
  }

  if (!adminSupabase) return summary;

  const eligible = questions.filter((q) => {
    if (q.audioUrl) return false;
    if (q.section === 'listening') return Boolean(extractSpeakableText(q));
    if (includeVocabulary && q.section === 'vocabulary') return Boolean(extractSpeakableText(q));
    return false;
  });

  summary.listening = eligible.filter((q) => q.section === 'listening').length;
  summary.vocabulary = eligible.filter((q) => q.section === 'vocabulary').length;
  if (eligible.length === 0) return summary;

  // Deduplicate identical scripts/words into one storage object
  const clips = new Map<
    string,
    { mp3Path: string; wavPath: string; text: string; lesson: boolean; targets: ExamAudioQuestion[] }
  >();

  // Prioritize listening clips before vocabulary so listening finishes first
  const ordered = [
    ...eligible.filter((q) => q.section === 'listening'),
    ...eligible.filter((q) => q.section === 'vocabulary'),
  ];

  for (const question of ordered) {
    const text = extractSpeakableText(question);
    if (!text) continue;
    const lesson = question.section === 'listening';
    let cacheKey: string;
    try {
      cacheKey = speechCacheKey({ text, languageCode, lesson });
    } catch (error: any) {
      question.audioStatus = 'failed';
      question.audioError = error?.message || 'No voice configured for language';
      summary.failed += 1;
      continue;
    }
    const mp3Path = examAudioObjectPath(languageCode, cacheKey, 'mp3');
    const wavPath = examAudioObjectPath(languageCode, cacheKey, 'wav');
    const existing = clips.get(mp3Path);
    if (existing) existing.targets.push(question);
    else clips.set(mp3Path, { mp3Path, wavPath, text, lesson, targets: [question] });
  }

  const deadline = Date.now() + (options.budgetMs ?? DEFAULT_BUDGET_MS);

  await mapWithConcurrency([...clips.values()], options.concurrency ?? DEFAULT_CONCURRENCY, async (clip) => {
    if (Date.now() > deadline) {
      for (const q of clip.targets) {
        if (options.markTimeoutAsFailed) {
          q.audioStatus = 'failed';
          q.audioError = 'Audio synthesis timed out';
          summary.failed += 1;
        } else {
          q.audioStatus = 'preparing';
          q.audioError = undefined;
          summary.pending += 1;
        }
      }
      return;
    }

    const mp3Url = publicUrlFor(clip.mp3Path);
    if (await objectExists(mp3Url)) {
      for (const q of clip.targets) {
        q.audioUrl = mp3Url;
        q.audioStatus = 'ready';
        q.audioError = undefined;
      }
      summary.reused += clip.targets.length;
      return;
    }

    const wavUrl = publicUrlFor(clip.wavPath);
    if (await objectExists(wavUrl)) {
      for (const q of clip.targets) {
        q.audioUrl = wavUrl;
        q.audioStatus = 'ready';
        q.audioError = undefined;
      }
      summary.reused += clip.targets.length;
      return;
    }

    // Attempt 1: Edge Neural TTS (fast, MP3, free)
    let storedUrl: string | null = null;
    let lastErr = '';
    try {
      const result = await speak({
        text: clip.text,
        languageCode,
        lesson: clip.lesson,
        timeoutMs: PER_CLIP_TIMEOUT_MS,
      });
      if (result.audio.length > 256) {
        storedUrl = await storeClip(clip.mp3Path, result.audio, 'audio/mpeg');
      }
    } catch (error: any) {
      lastErr = error?.message || 'Edge TTS failed';
    }

    // Attempt 2: Gemini 2.5 Flash Neural TTS fallback (WAV) if Edge failed
    if (!storedUrl && Date.now() <= deadline + 4000) {
      const wavBuf = await synthesizeGeminiFallback(clip.text);
      if (wavBuf && wavBuf.length > 512) {
        storedUrl = await storeClip(clip.wavPath, wavBuf, 'audio/wav');
      } else if (!lastErr) {
        lastErr = 'Voice synthesis returned empty audio';
      }
    }

    if (storedUrl) {
      for (const q of clip.targets) {
        q.audioUrl = storedUrl;
        q.audioStatus = 'ready';
        q.audioError = undefined;
      }
      summary.generated += clip.targets.length;
    } else {
      for (const q of clip.targets) {
        q.audioStatus = 'failed';
        q.audioError = lastErr || 'Audio generation failed';
      }
      summary.failed += clip.targets.length;
    }
  });

  return summary;
}

/** Backwards-compatible wrapper used by existing callers & tests. */
export async function prepareExamListeningAudio(
  questions: ExamAudioQuestion[],
  languageCode: string,
  options: { budgetMs?: number; concurrency?: number } = {},
): Promise<ExamAudioPrep> {
  return prepareExamAudio(questions, languageCode, { ...options, includeVocabulary: true });
}
