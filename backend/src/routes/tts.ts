import { Router } from 'express';
import { speak, voiceList, LANGUAGE_VOICES, sanitizeForSpeech } from '../lib/edgeTts.js';
import { getOpenAI } from '../lib/openai.js';
import { estimateAudioSeconds } from '../lib/plans.js';
import { enforceQuota } from '../middleware/planGuard.js';
import { requireSupabaseAuth } from '../middleware/supabaseAuth.js';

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
    console.warn('[tts] Edge neural voice failed, trying OpenAI neural TTS fallback:', error?.message);
    const openai = getOpenAI();
    if (openai) {
      try {
        const cleaned = sanitizeForSpeech(text).slice(0, 2600);
        const voice = role === 'male' ? 'onyx' : 'nova';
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
