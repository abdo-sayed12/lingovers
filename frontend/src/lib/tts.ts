import { API_BASE } from './api';
import { supabase } from './supabase';

/**
 * Neural speech.
 *
 * Audio is synthesised server-side by the Edge neural engine, in the voice of
 * the language being spoken (never a fixed English voice). The generated MP3 is
 * cached per phrase, so replaying a line costs nothing. If the engine is
 * unreachable the browser's own speech engine takes over in the same language,
 * and if that is missing too we stay silent rather than speak the wrong voice.
 */

export type SpeechRole = 'female' | 'male';

export interface SpeakOptions {
  /** Language code the text is written in, e.g. 'ar', 'ja'. */
  lang: string;
  role?: SpeechRole;
  /** 1 = engine default. Lesson audio defaults to slightly slower. */
  rate?: number;
  /** Mark lesson audio: a little slower with longer sentence pauses. */
  lesson?: boolean;
}

interface LanguageSpeech {
  /** BCP-47 tag used by the browser fallback and by the engine. */
  tag: string;
  /** Short label used in the UI. */
  label: string;
}

/** Every language the app teaches, with the tag its voice must use. */
export const SPEECH_LANGUAGES: Record<string, LanguageSpeech> = {
  en: { tag: 'en-GB', label: 'English' },
  es: { tag: 'es-ES', label: 'Spanish' },
  fr: { tag: 'fr-FR', label: 'French' },
  de: { tag: 'de-DE', label: 'German' },
  it: { tag: 'it-IT', label: 'Italian' },
  pt: { tag: 'pt-BR', label: 'Portuguese' },
  ru: { tag: 'ru-RU', label: 'Russian' },
  ar: { tag: 'ar-EG', label: 'Arabic' },
  tr: { tag: 'tr-TR', label: 'Turkish' },
  zh: { tag: 'zh-CN', label: 'Chinese' },
  ja: { tag: 'ja-JP', label: 'Japanese' },
  ko: { tag: 'ko-KR', label: 'Korean' },
};

export function speechLanguage(lang: string): LanguageSpeech {
  const key = String(lang || '').toLowerCase().split(/[-_]/)[0];
  return SPEECH_LANGUAGES[key] || { tag: 'en-GB', label: 'English' };
}

/* ------------------------------------------------------------------ *
 * Text preparation (the server repeats this before synthesis).
 * ------------------------------------------------------------------ */
const EMOJI =
  /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function cleanForSpeech(raw: string): string {
  return String(raw ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/<\/?[a-zA-Z][^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\bhttps?:\/\/\S+/gi, ' ')
    .replace(/\bwww\.\S+/gi, ' ')
    .replace(/\[\d{1,3}\]/g, ' ')
    .replace(/【[^】]*】/g, ' ')
    .replace(/[*_~#>|]+/g, ' ')
    .replace(/^\s*[-•·▪◦‣–—]\s+/gm, ' ')
    .replace(/#[\p{L}\p{N}_]+/gu, ' ')
    .replace(EMOJI, ' ')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/* ------------------------------------------------------------------ *
 * Cache: memory for the session, IndexedDB so a replay after a reload
 * never regenerates the same sentence.
 * ------------------------------------------------------------------ */
const DB_NAME = 'lingoverse-speech';
const STORE = 'audio';
const memory = new Map<string, Blob>();

function cacheKey(text: string, opts: SpeakOptions): string {
  return [
    opts.lang,
    opts.role || 'female',
    opts.rate ?? (opts.lesson ? 'lesson' : 'normal'),
    text,
  ].join('|');
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readCache(key: string): Promise<Blob | null> {
  const hit = memory.get(key);
  if (hit) return hit;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(key);
      request.onsuccess = () => {
        const value = request.result as Blob | undefined;
        if (value) memory.set(key, value);
        resolve(value || null);
      };
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeCache(key: string, blob: Blob): Promise<void> {
  memory.set(key, blob);
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(blob, key);
  } catch {
    /* cache is best effort */
  }
}

/* ------------------------------------------------------------------ *
 * Playback
 * ------------------------------------------------------------------ */
let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let playToken = 0;

export function stopSpeech(): void {
  playToken += 1;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

async function fetchAudio(text: string, opts: SpeakOptions): Promise<Blob> {
  // The endpoint is metered against the learner's plan, so the session token
  // travels with the request; without it the API answers 401.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const response = await fetch(`${API_BASE}/api/tts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      text,
      lang: opts.lang,
      role: opts.role || 'female',
      rate: opts.rate,
      lesson: Boolean(opts.lesson),
    }),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail?.error || `Voice engine responded ${response.status}`);
  }
  return response.blob();
}

function browserSpeak(text: string, opts: SpeakOptions, token: number): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // The tag comes from the text's own language, so Arabic is never read
    // with an English voice even in the fallback path.
    utterance.lang = speechLanguage(opts.lang).tag;
    utterance.rate = opts.rate ?? (opts.lesson ? 0.92 : 1);
    const voices = window.speechSynthesis.getVoices();
    const matching = voices.find((v) => v.lang.toLowerCase().startsWith(utterance.lang.toLowerCase().split('-')[0]));
    if (matching) utterance.voice = matching;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    if (token !== playToken) {
      resolve();
      return;
    }
    window.speechSynthesis.speak(utterance);
  });
}

/** Speak a phrase in its own language. Resolves when playback finishes. */
export async function speak(rawText: string, opts: SpeakOptions): Promise<void> {
  const text = cleanForSpeech(rawText);
  if (!text) return;
  stopSpeech();
  const token = playToken;

  const key = cacheKey(text, opts);
  try {
    let blob = await readCache(key);
    if (!blob) {
      blob = await fetchAudio(text, opts);
      if (blob.size < 512) throw new Error('empty audio');
      await writeCache(key, blob);
    }
    if (token !== playToken) return;

    const url = URL.createObjectURL(blob);
    currentUrl = url;
    const audio = new Audio(url);
    currentAudio = audio;
    await new Promise<void>((resolve) => {
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
    });
    if (currentUrl === url) {
      URL.revokeObjectURL(url);
      currentUrl = null;
    }
    currentAudio = null;
  } catch {
    // Engine down or blocked: same language, browser voice, never silence.
    await browserSpeak(text, opts, token);
  }
}

/** Warm the cache for lines the learner is about to hear. */
export async function preloadSpeech(items: { text: string; opts: SpeakOptions }[]): Promise<void> {
  for (const item of items.slice(0, 12)) {
    const text = cleanForSpeech(item.text);
    if (!text) continue;
    const key = cacheKey(text, item.opts);
    if (memory.has(key)) continue;
    try {
      const cached = await readCache(key);
      if (cached) continue;
      const blob = await fetchAudio(text, item.opts);
      if (blob.size >= 512) await writeCache(key, blob);
    } catch {
      return;
    }
  }
}

export interface VoiceCoverage {
  engine: string;
  languages: string[];
  voices: { language_code: string; locale: string; female: string; male: string }[];
}

/** Ask the API which voices it can produce (used by Settings and diagnostics). */
export async function getVoiceCoverage(): Promise<VoiceCoverage> {
  const response = await fetch(`${API_BASE}/api/tts/voices`);
  if (!response.ok) throw new Error(`Voice list unavailable (${response.status})`);
  return (await response.json()) as VoiceCoverage;
}
