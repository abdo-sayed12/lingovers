import { CHAT_MODEL, hasOpenAI, openai } from './openai.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface FailoverResult {
  reply: string;
  provider: 'openai' | 'gemini' | 'groq' | 'standby';
  model: string;
  attempted: string[];
}

export const AI_MODELS = {
  openai: process.env.OPENAI_MODEL || CHAT_MODEL,
  gemini: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  groq: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
};

export function getAIProvidersStatus() {
  const providers = [
    {
      slot: 1,
      id: 'openai',
      envKey: 'OPENAI_API_KEY',
      model: AI_MODELS.openai,
      configured: Boolean(hasOpenAI && openai),
    },
    {
      slot: 2,
      id: 'gemini',
      envKey: 'GEMINI_API_KEY',
      model: AI_MODELS.gemini,
      configured: Boolean(process.env.GEMINI_API_KEY),
    },
    {
      slot: 3,
      id: 'groq',
      envKey: 'GROQ_API_KEY',
      model: AI_MODELS.groq,
      configured: Boolean(process.env.GROQ_API_KEY),
    },
  ];
  const active = providers.find((p) => p.configured);
  return {
    connected: Boolean(active),
    provider: active ? active.id : 'ready-for-api-key',
    model: active ? active.model : 'standby',
    providers,
  };
}

/**
 * 3-Slot Automatic AI Failover Chain:
 * Slot 1: OpenAI (gpt-4o-mini) -> if missing/down/rate-limited ->
 * Slot 2: Google Gemini (gemini-2.5-flash) -> if missing/down/rate-limited ->
 * Slot 3: Groq (llama-3.3-70b-versatile) -> if none configured -> standby response.
 */
export async function runWithAIFailover(
  systemPrompt: string,
  history: ChatTurn[],
  userMessage: string,
  temperature = 0.6,
): Promise<FailoverResult> {
  const attempted: string[] = [];

  // ── SLOT 1: OpenAI ──────────────────────────────────────────────
  if (hasOpenAI && openai) {
    attempted.push('openai');
    try {
      const completion = await openai.chat.completions.create({
        model: AI_MODELS.openai,
        temperature,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history,
          { role: 'user', content: userMessage },
        ],
      });
      const text = completion.choices[0]?.message?.content?.trim();
      if (text) {
        return { reply: text, provider: 'openai', model: AI_MODELS.openai, attempted };
      }
    } catch (err) {
      console.warn('[AI Failover] Slot 1 (OpenAI) failed, switching to Slot 2 (Gemini):', err);
    }
  }

  // ── SLOT 2: Google Gemini ───────────────────────────────────────
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    attempted.push('gemini');
    try {
      const contents = [
        ...history.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser: ${userMessage}` }] },
      ];
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(AI_MODELS.gemini)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents, generationConfig: { temperature } }),
        },
      );
      if (resp.ok) {
        const data: any = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { reply: text, provider: 'gemini', model: AI_MODELS.gemini, attempted };
        }
      }
    } catch (err) {
      console.warn('[AI Failover] Slot 2 (Gemini) failed, switching to Slot 3 (Groq):', err);
    }
  }

  // ── SLOT 3: Groq (Llama 3.3 70B — OpenAI-compatible fast fallback) ──
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    attempted.push('groq');
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: AI_MODELS.groq,
          temperature,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (resp.ok) {
        const data: any = await resp.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return { reply: text, provider: 'groq', model: AI_MODELS.groq, attempted };
        }
      }
    } catch (err) {
      console.warn('[AI Failover] Slot 3 (Groq) failed:', err);
    }
  }

  // ── No API key configured or all 3 providers unavailable ────────
  return {
    reply: `🤖 [3-Provider AI Hub Ready — Add OPENAI_API_KEY, GEMINI_API_KEY, or GROQ_API_KEY in backend/.env]\n\nPreview: I received "${userMessage}". Once you paste 1 to 3 keys in backend/.env, requests will automatically fail over OpenAI → Gemini → Groq.`,
    provider: 'standby',
    model: 'standby',
    attempted,
  };
}
