import { OpenAI } from 'openai';

let cachedKey = '';
let cachedClient: OpenAI | null = null;

export function getOpenAI(): OpenAI | null {
  const apiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (cachedClient && cachedKey === apiKey) return cachedClient;
  cachedKey = apiKey;
  cachedClient = new OpenAI({ apiKey });
  return cachedClient;
}

export const openai = getOpenAI();
export const hasOpenAI = () => Boolean((process.env.OPENAI_API_KEY || '').trim());
export const CHAT_MODEL = process.env.OPENAI_MODEL || process.env.OPENAI_CHAT_MODEL || 'gpt-4o';
export const WHISPER_MODEL = 'whisper-1';
