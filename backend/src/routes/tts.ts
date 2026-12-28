import { Router } from 'express';
import { speak, voiceList, LANGUAGE_VOICES, sanitizeForSpeech } from '../lib/edgeTts.js';
import { getOpenAI } from '../lib/openai.js';
import { estimateAudioSeconds } from '../lib/plans.js';
import { enforceQuota } from '../middleware/planGuard.js';
import { requireSupabaseAuth } from '../middleware/supabaseAuth.js';

function pcm24kToWav(pcm: Buffer): Buffer {
  const header = Buffer.alloc(44);
  const sampleRate = 24000;
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function synthesizeWithGeminiTts(text: string, role: 'female' | 'male'): Promise<Buffer | null> {
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!geminiKey) return null;
  try {
    const voiceName = role === 'male' ? 'Puck' : 'Kore';
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
          },
        }),
        signal: AbortSignal.timeout(12000),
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

const router = Router();

/**
 * GET /api/tts/voices — the engine's coverage, per app language.
 * Useful for the client and for verifying that every language has a voice.
 */
router.get('/voices', (_req, res) => {
  const voices = voiceList();
  res.json({
    engine: 'edge-tts',
    provider: 'Microsoft Edge neural voices',
    languages: voices.map((v) => v.language_code),
    covered: voices.length === Object.keys(LANGUAGE_VOICES).length,
    voices,
  });
});

/**
 * POST /api/tts
 * body: { text, lang, role?: 'female' | 'male', rate?: number, lesson?: boolean }
 * returns: audio/mpeg
 *
 * The voice is chosen from `lang`, never from a fixed default, so Arabic is
 * never read by an English voice. The client falls back to the browser's
 * speech engine if this endpoint is unavailable.
 *
 * Audio is metered: the pricing page promises Spark "5 min audio practice /
 * day" and paid plans unlimited listening, so the seconds are charged to the
 * caller's plan before synthesis and refused with an Arabic sentence when the
 * daily allowance is gone.
 */
router.post(
  '/',
  requireSupabaseAuth,
  enforceQuota('audio_seconds', (req) => estimateAudioSeconds(String((req.body || {}).text || ''))),
  async (req, res) => {
  const { text, lang, role, rate, lesson } = (req.body || {}) as {
    text?: string;
    lang?: string;
    role?: string;
    rate?: number;
    lesson?: boolean;
  };

  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'text is required' });
    return;
  }
  if (!lang || typeof lang !== 'string') {
    res.status(400).json({ error: 'lang is required so the right voice can be chosen' });
    return;
  }
  if (!LANGUAGE_VOICES[lang.toLowerCase().split(/[-_]/)[0]]) {
    res.status(400).json({ error: `No neural voice for language "${lang}"`, fallback: 'browser' });
    return;
  }

  try {
    const result = await speak({
      text,
      languageCode: lang,
      role: role === 'male' ? 'male' : 'female',
      rate: typeof rate === 'number' && Number.isFinite(rate) ? rate : undefined,
      lesson: Boolean(lesson),
      timeoutMs: 5000,
      maxAttempts: 1,
    });

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', String(result.audio.length));
    // Deterministic per phrase: replay comes from the browser cache, not a
    // fresh synthesis.
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    res.setHeader('X-TTS-Voice', result.voice);
    res.setHeader('X-TTS-Locale', result.locale);
    res.setHeader('X-TTS-Rate', result.rate);
    res.setHeader('X-TTS-Key', result.cacheKey);
    res.setHeader('X-TTS-Cache', result.cached ? 'hit' : 'miss');
    res.end(result.audio);
  } catch (error: any) {
    console.warn('[tts] Edge neural voice failed, trying Gemini 2.5 Flash neural TTS:', error?.message);
    const cleaned = sanitizeForSpeech(text).slice(0, 1800);
    const voiceRole = role === 'male' ? 'male' : 'female';

    const geminiWav = await synthesizeWithGeminiTts(cleaned, voiceRole);
    if (geminiWav && geminiWav.length > 512) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(geminiWav.length));
      res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.setHeader('X-TTS-Voice', voiceRole === 'male' ? 'gemini-puck' : 'gemini-kore');
      res.setHeader('X-TTS-Locale', lang);
      res.end(geminiWav);
      return;
    }

    const openai = getOpenAI();
    if (openai) {
      try {
        const voice = voiceRole === 'male' ? 'onyx' : 'nova';
        const speech = await openai.audio.speech.create({
          model: 'tts-1',
          voice,
          input: cleaned,
          response_format: 'mp3',
          speed: typeof rate === 'number' && Number.isFinite(rate) ? Math.max(0.5, Math.min(2.0, rate)) : 1.0,
        });
        const audioBuf = Buffer.from(await speech.arrayBuffer());
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Length', String(audioBuf.length));
        res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
        res.setHeader('X-TTS-Voice', `openai-${voice}`);
        res.setHeader('X-TTS-Locale', lang);
        res.end(audioBuf);
        return;
      } catch (oaErr: any) {
        console.error('[tts] OpenAI TTS fallback also failed:', oaErr?.message);
      }
    }
    res.status(503).json({
      error: 'Voice engine unavailable',
      detail: error?.message || 'unknown error',
      fallback: 'browser',
    });
  }
});

export default router;
