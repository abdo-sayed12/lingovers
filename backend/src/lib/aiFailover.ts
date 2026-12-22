import { CHAT_MODEL, getOpenAI } from './openai.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type ProviderId = 'openai' | 'gemini' | 'groq' | 'standby';

export interface FailoverResult {
  reply: string;
  provider: ProviderId;
  model: string;
  attempted: string[];
}

export const AI_MODELS = {
  openai: process.env.OPENAI_MODEL || CHAT_MODEL || 'gpt-4o',
  gemini: process.env.GEMINI_MODEL || 'gemini-3.5-flash',
  geminiFallback: 'gemini-3.5-flash-lite',
  groq: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
  groqFallback: 'openai/gpt-oss-120b',
};

function stripThinkingTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export function getAIProvidersStatus() {
  const providers = [
    {
      slot: 1,
      id: 'openai' as const,
      envKey: 'OPENAI_API_KEY',
      model: AI_MODELS.openai,
      configured: Boolean((process.env.OPENAI_API_KEY || '').trim()),
    },
    {
      slot: 2,
      id: 'gemini' as const,
      envKey: 'GEMINI_API_KEY',
      model: AI_MODELS.gemini,
      configured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    },
    {
      slot: 3,
      id: 'groq' as const,
      envKey: 'GROQ_API_KEY',
      model: AI_MODELS.groq,
      configured: Boolean((process.env.GROQ_API_KEY || '').trim()),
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
 * Slot 1: OpenAI (gpt-4o) -> if missing/no-credits/rate-limited ->
 * Slot 2: Google Gemini (gemini-3.5-flash -> gemini-3.5-flash-lite) -> if unavailable ->
 * Slot 3: Groq (qwen/qwen3.8-27b -> openai/gpt-oss-120b) -> if none configured -> standby.
 */
export async function runWithAIFailover(
  systemPrompt: string,
  history: ChatTurn[],
  userMessage: string,
  temperature = 0.72,
  jsonMode = false,
): Promise<FailoverResult> {
  const attempted: string[] = [];

  // ── SLOT 1: OpenAI (gpt-4o) ─────────────────────────────────────
  const openai = getOpenAI();
  if (openai) {
    attempted.push('openai');
    try {
      const completion = await openai.chat.completions.create({
        model: AI_MODELS.openai,
        temperature,
        ...(jsonMode ? { response_format: { type: 'json_object' as const } } : {}),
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
    } catch (err: any) {
      console.warn('[AI Failover] Slot 1 (OpenAI) unavailable, switching to Slot 2 (Gemini):', err?.status || err?.message);
    }
  }

  // ── SLOT 2: Google Gemini (gemini-3.5-flash -> gemini-3.5-flash-lite) ──
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    attempted.push('gemini');
    const geminiModels = [AI_MODELS.gemini, AI_MODELS.geminiFallback];
    for (const modelName of geminiModels) {
      try {
        const contents = [
          ...history.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          { role: 'user', parts: [{ text: userMessage }] },
        ];
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: {
                temperature,
                ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
              },
            }),
          },
        );
        if (resp.ok) {
          const data: any = await resp.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            return { reply: text, provider: 'gemini', model: modelName, attempted };
          }
        } else {
          console.warn(`[AI Failover] Gemini ${modelName} HTTP ${resp.status}`);
        }
      } catch (err: any) {
        console.warn(`[AI Failover] Gemini ${modelName} error:`, err?.message);
      }
    }
  }

  // ── SLOT 3: Groq (qwen/qwen3.8-27b -> openai/gpt-oss-120b) ─────
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    attempted.push('groq');
    const groqModels = [AI_MODELS.groq, AI_MODELS.groqFallback];
    for (const modelName of groqModels) {
      try {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: modelName,
            temperature,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
            messages: [
              { role: 'system', content: systemPrompt },
              ...history,
              { role: 'user', content: userMessage },
            ],
          }),
        });
        if (resp.ok) {
          const data: any = await resp.json();
          const raw = data?.choices?.[0]?.message?.content || '';
          const text = stripThinkingTags(raw);
          if (text) {
            return { reply: text, provider: 'groq', model: modelName, attempted };
          }
        } else {
          console.warn(`[AI Failover] Groq ${modelName} HTTP ${resp.status}`);
        }
      } catch (err: any) {
        console.warn(`[AI Failover] Groq ${modelName} error:`, err?.message);
      }
    }
  }

  // ── Standby fallback when no provider succeeded ─────────────────
  return {
    reply: `🤖 [3-Provider AI Hub Ready — Add OPENAI_API_KEY, GEMINI_API_KEY, or GROQ_API_KEY in backend/.env]\n\nPreview: I received "${userMessage}". Once you paste 1 to 3 working keys in backend/.env, requests will automatically fail over OpenAI → Gemini → Groq.`,
    provider: 'standby',
    model: 'standby',
    attempted,
  };
}

/**
 * Real token-by-token streaming across all 3 providers with automatic failover:
 * OpenAI stream -> Gemini SSE stream -> Groq SSE stream -> non-streaming fallback.
 */
export async function streamWithAIFailover(
  systemPrompt: string,
  history: ChatTurn[],
  userMessage: string,
  onToken: (token: string, provider: ProviderId, model: string) => void,
  isAborted: () => boolean,
  temperature = 0.72,
): Promise<{ provider: ProviderId; model: string }> {
  // ── SLOT 1: OpenAI Live Stream ──────────────────────────────────
  const openai = getOpenAI();
  if (openai) {
    try {
      const stream = await openai.chat.completions.create({
        model: AI_MODELS.openai,
        temperature,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history,
          { role: 'user', content: userMessage },
        ],
      });
      let emitted = false;
      for await (const chunk of stream) {
        if (isAborted()) return { provider: 'openai', model: AI_MODELS.openai };
        const token = chunk.choices[0]?.delta?.content;
        if (token) {
          emitted = true;
          onToken(token, 'openai', AI_MODELS.openai);
        }
      }
      if (emitted) return { provider: 'openai', model: AI_MODELS.openai };
    } catch (err: any) {
      console.warn('[AI Stream Failover] Slot 1 (OpenAI) failed, switching to Slot 2 (Gemini):', err?.status || err?.message);
    }
  }

  // ── SLOT 2: Google Gemini Live SSE Stream ───────────────────────
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    for (const modelName of [AI_MODELS.gemini, AI_MODELS.geminiFallback]) {
      try {
        const contents = [
          ...history.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          { role: 'user', parts: [{ text: userMessage }] },
        ];
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature },
            }),
          },
        );
        if (resp.ok && resp.body) {
          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let emitted = false;
          while (true) {
            if (isAborted()) {
              await reader.cancel().catch(() => {});
              return { provider: 'gemini', model: modelName };
            }
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const raw = line.slice(6).trim();
              if (!raw || raw === '[DONE]') continue;
              try {
                const parsed = JSON.parse(raw);
                const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) {
                  emitted = true;
                  onToken(text, 'gemini', modelName);
                }
              } catch {
                // ignore partial SSE JSON frames
              }
            }
          }
          if (emitted) return { provider: 'gemini', model: modelName };
        }
      } catch (err: any) {
        console.warn(`[AI Stream Failover] Gemini ${modelName} stream failed:`, err?.message);
      }
    }
  }

  // ── SLOT 3: Groq Live SSE Stream ────────────────────────────────
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey) {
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
          stream: true,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (resp.ok && resp.body) {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let emitted = false;
        let inThink = false;
        while (true) {
          if (isAborted()) {
            await reader.cancel().catch(() => {});
            return { provider: 'groq', model: AI_MODELS.groq };
          }
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const raw = line.slice(6).trim();
            if (!raw || raw === '[DONE]') continue;
            try {
              const parsed = JSON.parse(raw);
              let token: string = parsed?.choices?.[0]?.delta?.content || '';
              if (!token) continue;
              if (token.includes('<think>')) inThink = true;
              if (inThink) {
                if (token.includes('</think>')) {
                  inThink = false;
                  token = token.split('</think>').pop() || '';
                } else {
                  continue;
                }
              }
              if (token) {
                emitted = true;
                onToken(token, 'groq', AI_MODELS.groq);
              }
            } catch {
              // ignore partial frames
            }
          }
        }
        if (emitted) return { provider: 'groq', model: AI_MODELS.groq };
      }
    } catch (err: any) {
      console.warn('[AI Stream Failover] Slot 3 (Groq) failed:', err?.message);
    }
  }

  // Final fallback
  const fallback = await runWithAIFailover(systemPrompt, history, userMessage, temperature);
  const words = fallback.reply.split(/(\s+)/);
  for (const part of words) {
    if (isAborted()) break;
    onToken(part, fallback.provider, fallback.model);
    await new Promise((r) => setTimeout(r, 15));
  }
  return { provider: fallback.provider, model: fallback.model };
}
