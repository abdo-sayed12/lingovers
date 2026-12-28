/**
 * Edge TTS — Microsoft's free neural voice endpoint.
 *
 * No API key, no paid dependency. Speaks any of the 309 voices the endpoint
 * exposes, so every language LingoVerse teaches gets a native voice.
 *
 * The endpoint is the same one Microsoft Edge's "Read aloud" feature uses. It
 * is an unofficial, undocumented surface: it can change without notice, so the
 * caller must always keep a fallback (the browser's own speech engine).
 */
import crypto from 'node:crypto';
import WebSocket from 'ws';

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR_VERSION = CHROMIUM_FULL_VERSION.split('.')[0];
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const WSS_URL =
  `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1` +
  `?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;
const AUDIO_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

/* ------------------------------------------------------------------ *
 * Voice catalogue: one native female and male voice per app language.
 * Names verified against the live voices/list endpoint.
 * ------------------------------------------------------------------ */
export interface VoicePair {
  locale: string;
  female: string;
  male: string;
}

export const LANGUAGE_VOICES: Record<string, VoicePair> = {
  en: { locale: 'en-US', female: 'en-US-AvaMultilingualNeural', male: 'en-US-AndrewMultilingualNeural' },
  es: { locale: 'es-ES', female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' },
  fr: { locale: 'fr-FR', female: 'fr-FR-VivienneMultilingualNeural', male: 'fr-FR-RemyMultilingualNeural' },
  de: { locale: 'de-DE', female: 'de-DE-SeraphinaMultilingualNeural', male: 'de-DE-FlorianMultilingualNeural' },
  it: { locale: 'it-IT', female: 'it-IT-IsabellaNeural', male: 'it-IT-GiuseppeMultilingualNeural' },
  pt: { locale: 'pt-BR', female: 'pt-BR-ThalitaMultilingualNeural', male: 'pt-BR-AntonioNeural' },
  ru: { locale: 'ru-RU', female: 'ru-RU-SvetlanaNeural', male: 'ru-RU-DmitryNeural' },
  ar: { locale: 'ar-EG', female: 'ar-EG-SalmaNeural', male: 'ar-EG-ShakirNeural' },
  tr: { locale: 'tr-TR', female: 'tr-TR-EmelNeural', male: 'tr-TR-AhmetNeural' },
  zh: { locale: 'zh-CN', female: 'zh-CN-XiaoxiaoNeural', male: 'zh-CN-YunxiNeural' },
  ja: { locale: 'ja-JP', female: 'ja-JP-NanamiNeural', male: 'ja-JP-KeitaNeural' },
  ko: { locale: 'ko-KR', female: 'ko-KR-SunHiNeural', male: 'ko-KR-InJoonNeural' },
};

export function resolveVoice(languageCode: string, role: 'female' | 'male' = 'female'): VoicePair {
  const key = String(languageCode || '').toLowerCase().split(/[-_]/)[0];
  const pair = LANGUAGE_VOICES[key];
  if (pair) return pair;
  // Unknown language: never guess another language's voice silently. The route
  // rejects it so the client can use its own speech engine with the right tag.
  throw new Error(`No neural voice configured for language "${languageCode}"`);
}

export function voiceList() {
  return Object.entries(LANGUAGE_VOICES).map(([code, v]) => ({
    language_code: code,
    locale: v.locale,
    female: v.female,
    male: v.male,
  }));
}

/* ------------------------------------------------------------------ *
 * Sec-MS-GEC token (the endpoint's client validation header).
 * Ported from the MIT-licensed edge-tts project (rany2/edge-tts).
 * ------------------------------------------------------------------ */
const MASK = 0xffffffffn;
const WIN_EPOCH = 11644473600;
const S_TO_NS = 1e9;

const SHA256_INITIAL = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];
const SHA256_STATE = [
  0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a, 0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2,
];
const SHA256_SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba, 0xa622ee8c, 0xd1dd9491, 0xc0dd25a0,
  0xf9e70ab6, 0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33, 0xd258b060, 0x72766564,
];
const SHA256_ROUND_CONSTANTS = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const SHA256_ADJUSTMENT = 0xc9dc06a7;
const SHA256_BLOCK_CONSTANTS = [
  ...SHA256_ROUND_CONSTANTS.slice(0, 14),
  SHA256_ADJUSTMENT,
  ...SHA256_ROUND_CONSTANTS.slice(15),
];
const SHA256_SIGMA0_ADJUSTMENT = 0x059c0b80;
const SHA256_SIGMA1_ADJUSTMENT = 0x000b92c0;

const CS64_COEFFICIENTS: Array<[number, number]> = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d], [0x3beb65bc, 0x29514038],
  [0xc89c5933, 0xb328cbdf], [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c],
  [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb], [0x06064cf3, 0xfa51a3da],
  [0xda79fa60, 0x207cc464], [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167],
];
const CS64_FACTOR = 0x82893933;
const CS64_ADJUSTMENT0 = 0xf2f90b1a;
const CS64_ADJUSTMENT1 = 0x0b1a0000;

const mask = (v: bigint): number => Number(v & MASK);
const rol16 = (value: number): number => {
  const v = BigInt(value) & MASK;
  return mask((v << 16n) | (v >> 16n));
};
const rotr = (value: number, n: number): number => {
  const v = BigInt(value) & MASK;
  const bits = BigInt(n);
  return mask((v >> bits) | (v << (32n - bits)));
};

function wordsLe4Even(data: Buffer): number[] {
  const padLength = (4 - (data.length % 4)) % 4;
  const padded = Buffer.concat([data, Buffer.alloc(padLength)]);
  const words: number[] = [];
  for (let i = 0; i < padded.length; i += 4) words.push(padded.readUInt32LE(i));
  if (words.length % 2) words.push(0);
  return words;
}

function sigma0Small(value: number): number {
  const v = BigInt(value) & MASK;
  return mask((v >> 7n) ^ (v << 25n) ^ (v >> 18n) ^ (v << 14n) ^ (v >> 3n));
}

function sigma1Small(value: number): number {
  const v = BigInt(value) & MASK;
  return mask((v >> 17n) ^ (v << 15n) ^ (v >> 19n) ^ (v << 13n) ^ (v >> 10n));
}

function sha256Rounds(state: number[], words: number[], firstRound = 0): number[] {
  let [a, b, c, d, e, f, g, h] = state;
  const constants = firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
  for (let index = firstRound; index < 64; index += 1) {
    const ch = (e & f) ^ (~e & g);
    const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ch + constants[index] + words[index]) >>> 0;
    const maj = (a & b) | (c & (a | b));
    const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + maj) >>> 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function expandSchedule(words: number[], firstWord = 16): void {
  for (let index = firstWord; index < 64; index += 1) {
    words.push(
      (sigma1Small(words[index - 2]) +
        words[index - 7] +
        sigma0Small(words[index - 15]) +
        words[index - 16]) >>> 0,
    );
  }
}

function sha256Init(data: Buffer): number[] {
  const words: number[] = new Array(14).fill(0);
  words.push(data.readUIntBE(0, 3));
  words.push(data.readUIntBE(3, 4));
  for (let index = 16; index < 30; index += 1) {
    let value = SHA256_SCHEDULE[index - 16];
    if (index - 2 >= 14) {
      value +=
        index === 16
          ? sigma1Small(words[index - 2]) ^ SHA256_SIGMA1_ADJUSTMENT
          : sigma1Small(words[index - 2]);
    }
    if (index - 7 >= 14) value += words[index - 7];
    if (index - 15 >= 14) {
      value +=
        index === 29
          ? sigma0Small(words[index - 15]) ^ SHA256_SIGMA0_ADJUSTMENT
          : sigma0Small(words[index - 15]);
    }
    words.push(value >>> 0);
  }
  words.push(
    (sigma1Small(words[28]) +
      words[23] +
      sigma0Small(words[15]) +
      words[14] +
      SHA256_ADJUSTMENT -
      SHA256_ROUND_CONSTANTS[14]) >>> 0,
  );
  expandSchedule(words, 31);
  const working = sha256Rounds(SHA256_STATE, words, 14);
  return SHA256_INITIAL.map((x, i) => (x + working[i]) >>> 0);
}

function sha256Digest(data: Buffer): Buffer {
  if (data.length < 7) throw new Error('Token salt must contain at least seven bytes');
  const length = 57 + data.length;
  const padding = Buffer.alloc(((55 - length) % 64 + 64) % 64);
  const tail = Buffer.alloc(8);
  tail.writeBigUInt64BE(BigInt(length * 8));
  const padded = Buffer.concat([data.subarray(7), Buffer.from([0x80]), padding, tail]);
  let state = sha256Init(data.subarray(0, 7));
  for (let offset = 0; offset < padded.length; offset += 64) {
    const block = padded.subarray(offset, offset + 64);
    const words: number[] = [];
    for (let i = 0; i < 16; i += 1) words.push(block.readUInt32BE(i * 4));
    expandSchedule(words);
    const working = sha256Rounds(state, words);
    state = state.map((x, i) => (x + working[i]) >>> 0);
  }
  const out = Buffer.alloc(32);
  state.forEach((word, i) => out.writeUInt32BE(word, i * 4));
  return out;
}

function cs64Digest(data: Buffer, digest: Buffer): [number, number] {
  const keyA = (digest.readUInt32LE(0) | 1) >>> 0;
  const keyB = (digest.readUInt32LE(4) | 1) >>> 0;
  const factors = [Number((BigInt(keyA) * BigInt(CS64_FACTOR)) & MASK), Number((BigInt(keyB) * BigInt(CS64_FACTOR)) & MASK)];

  const terms: number[] = CS64_COEFFICIENTS.map(([coefficient], index) =>
    Number((BigInt(coefficient) * BigInt(factors[index % 2])) & MASK),
  );
  const offsets: number[] = CS64_COEFFICIENTS.map(([, offset]) => offset);

  const words = wordsLe4Even(Buffer.concat([Buffer.from([0x00]), data]));
  words.forEach((word, index) => {
    const key = index % 2 === 0 ? keyA : keyB;
    let term = Number((BigInt(word) * BigInt(key)) & MASK);
    let offset = Number(
      (BigInt(rol16(word)) * BigInt(index % 2 === 0 ? 0xef0569fb : 0xc31713db)) & MASK,
    );
    if (index === 0) {
      term = (term + Number((BigInt(CS64_ADJUSTMENT0) * BigInt(factors[0])) & MASK)) >>> 0;
      offset = (offset + CS64_ADJUSTMENT1) >>> 0;
    }
    terms.push(term);
    offsets.push(offset);
  });

  let swapAcc = 0;
  let swapLast = 0;
  let state = 0;
  let acc = 0;
  for (let index = 0; index < terms.length; index += 2) {
    const x = terms[index];
    const y = terms[index + 1];
    let t = rol16((offsets[index] + x) >>> 0);
    let q = Number((BigInt(t) * 0x76f50f34n) & MASK);
    swapAcc = (swapAcc + (Number((BigInt(rol16(q)) * 0xc3efea97n) & MASK) + q)) >>> 0;
    t = rol16((offsets[index + 1] + y) >>> 0);
    q = Number((BigInt(t) * 0x1881ce3cn) & MASK);
    swapLast = Number((BigInt(rol16(q)) * 0x35bd1ec9n + BigInt(q)) & MASK);
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = Number((BigInt(state) * BigInt(keyA) + BigInt(x)) & MASK);
    state = Number((BigInt(rol16(state)) * 0xcf98b111n) & MASK);
    state = Number((BigInt(rol16(state)) * 0x87085b9fn) & MASK);
    state = Number((BigInt(rol16(state)) * 0x12ceb96dn) & MASK);
    state = Number((BigInt(rol16(state)) * 0x257e1d83n) & MASK);
    acc = (acc + state) >>> 0;
    let t2 = Number((BigInt(state) * BigInt(keyB) + BigInt(y)) & MASK);
    t2 = Number((BigInt(rol16(t2)) * 0xa27416f5n) & MASK);
    t2 = Number((BigInt(rol16(t2)) * 0xd38396ffn) & MASK);
    state = Number(
      (BigInt(rol16(Number((BigInt(rol16(t2)) * 0x7c932b89n) & MASK))) * 0xbfa49f69n) & MASK,
    );
    acc = (acc + state) >>> 0;
  }
  return [(swapLast ^ state) >>> 0, (swapAcc ^ acc) >>> 0];
}

function tokenHash(data: Buffer): [string, string] {
  const digest = sha256Digest(data);
  const [wordA, wordB] = cs64Digest(data, digest);
  const packed = Buffer.alloc(8);
  packed.writeUInt32LE(wordA, 0);
  packed.writeUInt32LE(wordB, 4);
  return [packed.toString('hex').toUpperCase(), digest.toString('hex').toUpperCase()];
}

/** Sec-MS-GEC value: "<cs64>-<sha256>" for the current 5-minute window. */
export function secMsGec(unixSeconds = Date.now() / 1000): string {
  let ticks = unixSeconds + WIN_EPOCH;
  ticks -= ticks % 300;
  ticks *= S_TO_NS / 100;
  const [cs64, sha] = tokenHash(Buffer.from(`${Math.round(ticks)}${TRUSTED_CLIENT_TOKEN}`, 'ascii'));
  return `${cs64}-${sha}`;
}

/* ------------------------------------------------------------------ *
 * Text preparation: nothing but speakable prose reaches the engine.
 * ------------------------------------------------------------------ */
const EMOJI =
  /[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function sanitizeForSpeech(raw: string): string {
  let text = String(raw ?? '');
  text = text.replace(/```[\s\S]*?```/g, ' '); // fenced code
  text = text.replace(/`([^`]*)`/g, '$1'); // inline code
  text = text.replace(/<\/?[a-zA-Z][^>]*>/g, ' '); // html/xml tags
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1'); // images
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'); // links keep their label
  text = text.replace(/\bhttps?:\/\/\S+/gi, ' ');
  text = text.replace(/\bwww\.\S+/gi, ' ');
  text = text.replace(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g, ' ');
  text = text.replace(/\[\d{1,3}\]/g, ' '); // [1] citations
  text = text.replace(/【[^】]*】/g, ' ');
  text = text.replace(/\(\s*(?:source|via|ref)\s*:[^)]*\)/gi, ' ');
  text = text.replace(/[*_~#>|]+/g, ' '); // markdown emphasis / headings / quotes
  text = text.replace(/^\s*[-•·▪◦‣–—]\s+/gm, ' '); // bullet characters
  text = text.replace(/#[\p{L}\p{N}_]+/gu, ' '); // hashtags
  text = text.replace(EMOJI, ' ');
  text = text.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
  text = text.replace(/\s*\n\s*/g, '\n');
  text = text.replace(/[ \t]{2,}/g, ' ');
  return text.trim();
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * The endpoint rejects SSML <break> elements, so pauses come from real
 * sentence boundaries instead: every line ends as a sentence and the engine
 * breathes on the punctuation, which keeps the read natural without markup.
 */
function withPauses(text: string): string {
  return text
    .split(/\n+/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      return /[.!?…。！？؟:;,'"”’)]$/.test(trimmed) ? trimmed : `${trimmed}.`;
    })
    .filter(Boolean)
    .join(' ');
}

export interface SpeechOptions {
  text: string;
  languageCode: string;
  role?: 'female' | 'male';
  /** Words per minute hint. Lesson audio runs slightly slower than default. */
  rate?: number;
  lesson?: boolean;
  timeoutMs?: number;
  /** Override retry count (default 3 for batch jobs; use 1 for interactive click-time TTS). */
  maxAttempts?: number;
}

function rateToPercent(rate?: number, lesson?: boolean): string {
  if (typeof rate === 'number' && Number.isFinite(rate)) {
    const pct = Math.max(-50, Math.min(100, Math.round((rate - 1) * 100)));
    return `${pct >= 0 ? '+' : ''}${pct}%`;
  }
  return lesson ? '-8%' : '+0%';
}

export interface SynthesizedAudio {
  audio: Buffer;
  voice: string;
  locale: string;
  rate: string;
  spokenText: string;
}

const MAX_SPEECH_CHARS = 2600;

/** Trim to a sentence boundary so a long lesson never times out mid-request. */
export function clampForSpeech(text: string, max = MAX_SPEECH_CHARS): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max);
  const cut = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  return cut > max * 0.5 ? slice.slice(0, cut + 1) : slice;
}

async function synthesizeOnce(options: SpeechOptions): Promise<SynthesizedAudio> {
  const pair = resolveVoice(options.languageCode, options.role || 'female');
  const voice = options.role === 'male' ? pair.male : pair.female;
  const rate = rateToPercent(options.rate, options.lesson);
  const spokenText = clampForSpeech(sanitizeForSpeech(options.text));
  if (!spokenText) throw new Error('Nothing to speak after cleaning the text');

  const connectionId = crypto.randomUUID().replace(/-/g, '');
  const url =
    `${WSS_URL}&ConnectionId=${connectionId}` +
    `&Sec-MS-GEC=${secMsGec()}` +
    `&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;
  const muid = crypto.randomBytes(16).toString('hex').toUpperCase();
  const ws = new WebSocket(url, {
    headers: {
      Pragma: 'no-cache',
      'Cache-Control': 'no-cache',
      Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
      'Sec-WebSocket-Version': '13',
      'User-Agent':
        `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ` +
        `(KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 ` +
        `Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept-Language': 'en-US,en;q=0.9',
      Cookie: `muid=${muid};`,
    },
    handshakeTimeout: options.timeoutMs ?? 8000,
  });

  const chunks: Buffer[] = [];
  let turnEnded = false;
  const timeoutMs = options.timeoutMs ?? 12000;

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      reject(new Error('Edge TTS timed out'));
    }, timeoutMs);

    ws.on('open', () => {
      ws.send(
        `X-Timestamp:${new Date().toString()}\r\n` +
          `Content-Type:application/json; charset=utf-8\r\n` +
          `Path:speech.config\r\n\r\n` +
          JSON.stringify({
            context: {
              synthesis: {
                audio: {
                  metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
                  outputFormat: AUDIO_FORMAT,
                },
              },
            },
          }),
      );
      const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${pair.locale}'>` +
        `<voice name='${voice}'><prosody pitch='+0Hz' rate='${rate}' volume='+0%'>` +
        `${escapeXml(withPauses(spokenText))}` +
        `</prosody></voice></speak>`;
      ws.send(
        `X-RequestId:${connectionId}\r\n` +
          `Content-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${new Date().toISOString()}Z\r\n` +
          `Path:ssml\r\n\r\n` +
          ssml,
      );
    });

    ws.on('message', (data: Buffer, isBinary: boolean) => {
      if (!isBinary) {
        const message = data.toString();
        if (message.includes('Path:turn.end')) {
          turnEnded = true;
          clearTimeout(timer);
          try {
            ws.close();
          } catch {
            /* ignore */
          }
          resolve();
        }
        return;
      }
      // Binary frames carry a 2-byte big-endian header length, then the header
      // block, then the MP3 payload.
      const buffer = Buffer.from(data as Buffer);
      if (buffer.length < 2) return;
      const headerLength = buffer.readUInt16BE(0);
      const payloadStart = 2 + headerLength;
      if (payloadStart >= buffer.length) return;
      chunks.push(buffer.subarray(payloadStart));
    });

    ws.on('error', (error: Error) => {
      clearTimeout(timer);
      reject(error);
    });

    ws.on('close', () => {
      clearTimeout(timer);
      if (turnEnded) resolve();
      else reject(new Error('Edge TTS connection closed before turn.end'));
    });
  });

  const audio = Buffer.concat(chunks);
  if (!turnEnded) throw new Error('Edge TTS connection closed before the audio finished');
  if (!audio.length) throw new Error('Edge TTS returned no audio');
  return { audio, voice, locale: pair.locale, rate, spokenText };
}

/**
 * The service occasionally drops a connection when requests arrive close
 * together. Two retries with a short backoff turn that into a non-event.
 */
export async function synthesizeSpeech(options: SpeechOptions): Promise<SynthesizedAudio> {
  const attempts = Math.max(1, Math.min(3, options.maxAttempts ?? 3));
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await synthesizeOnce(options);
    } catch (error) {
      lastError = error as Error;
      if (attempt < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 250 + attempt * 550));
    }
  }
  throw lastError ?? new Error('Edge TTS failed');
}

/* ------------------------------------------------------------------ *
 * Small in-process cache: a replayed phrase inside the same warm
 * function instance never hits the network again.
 * ------------------------------------------------------------------ */
const CACHE_LIMIT = 240;
const cache = new Map<string, SynthesizedAudio>();

export function speechCacheKey(options: SpeechOptions): string {
  const pair = resolveVoice(options.languageCode, options.role || 'female');
  return crypto
    .createHash('sha256')
    .update(
      [
        options.role === 'male' ? pair.male : pair.female,
        rateToPercent(options.rate, options.lesson),
        clampForSpeech(sanitizeForSpeech(options.text)),
      ].join('\u0001'),
    )
    .digest('hex');
}

export function getCachedSpeech(key: string): SynthesizedAudio | undefined {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
  }
  return hit;
}

export function setCachedSpeech(key: string, value: SynthesizedAudio): void {
  cache.set(key, value);
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export async function speak(options: SpeechOptions): Promise<SynthesizedAudio & { cacheKey: string; cached: boolean }> {
  const key = speechCacheKey(options);
  const cached = getCachedSpeech(key);
  if (cached) return { ...cached, cacheKey: key, cached: true };
  const result = await synthesizeSpeech(options);
  setCachedSpeech(key, result);
  return { ...result, cacheKey: key, cached: false };
}
