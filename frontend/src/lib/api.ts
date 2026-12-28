import { supabase } from './supabase';
import type { CEFRLevel, WritingSuggestion } from '@/types';

// Production API base URL (stripped of trailing slash; empty uses Vite dev proxy)
export const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export interface WritingAnalysis {
  score: number;
  cefr: string;
  suggestions: WritingSuggestion[];
  engine: 'rules' | 'openai' | 'gemini' | 'groq';
  summary?: string;
}

export interface SpeakingAnalysis {
  transcript: string;
  score: number;
  feedback: string;
  focus?: string;
  great?: string;
  engine: string;
}

export interface StudyPlanWeek {
  week: number;
  title: string;
  focus: string;
  tasks: string[];
}

export interface StudyPlan {
  language: string;
  currentLevel: CEFRLevel;
  targetLevel: CEFRLevel;
  goal: string;
  dailyMinutes: number;
  fullJourney: boolean;
  summary: string;
  focusSkills: string[];
  weeklyPlan: StudyPlanWeek[];
  generatedAt: string;
  engine: string;
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = await authHeaders();
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers || {}),
    },
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      response.ok
        ? 'Unexpected server response (received HTML instead of JSON). Please check your API connection.'
        : `Server error (${response.status}). Please try again.`,
    );
  }
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function generateStudyPlan(params: {
  level: CEFRLevel;
  languageName: string;
  goal: string;
  dailyMinutes: number;
  fullJourney?: boolean;
}): Promise<StudyPlan> {
  return request<StudyPlan>('/api/ai/study-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function analyzeWriting(text: string): Promise<WritingAnalysis> {
  return request<WritingAnalysis>('/api/ai/writing/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

export async function askWritingCoach(question: string, context: string): Promise<{ reply: string; engine: string }> {
  return request('/api/ai/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, context }),
  });
}

export async function analyzeSpeaking(audio: Blob, sentence: string, transcript = ''): Promise<SpeakingAnalysis> {
  const form = new FormData();
  form.append('audio', audio, 'recording.webm');
  form.append('sentence', sentence);
  if (transcript) form.append('transcript', transcript);
  return request<SpeakingAnalysis>('/api/ai/speaking/analyze', {
    method: 'POST',
    body: form,
  });
}

export async function sendRoleplayMessage(params: {
  character: string;
  scenario: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  userMessage: string;
}): Promise<{ reply: string; engine: string }> {
  return request('/api/ai/roleplay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export interface QuotaSnapshot {
  allowed?: boolean;
  plan: string;
  feature: string;
  period?: string;
  used: number;
  /** null means unlimited */
  limit: number | null;
  remaining: number | null;
  resets_at?: string | null;
}

export interface AIStatus {
  connected: boolean;
  provider: 'openai' | 'gemini' | 'groq' | 'ready-for-api-key';
  model: string;
  plan?: string;
  limits: Record<string, number>;
  /** What the server actually enforces right now, per metered feature. */
  quotas?: Record<string, QuotaSnapshot | null>;
}

export async function getAIStatus(): Promise<AIStatus> {
  return request<AIStatus>('/api/ai/status');
}

export async function sendAITutorMessage(params: {
  message: string;
  mode: string;
  language: string;
  level: string;
  plan: string;
  usedToday: number;
  history: { role: 'user' | 'assistant'; content: string }[];
}): Promise<{ reply: string; provider: string; model: string; limit: number }> {
  return request('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function streamAITutorMessage(
  params: {
    message: string;
    mode: string;
    language: string;
    level: string;
    plan: string;
    usedToday: number;
    history: { role: 'user' | 'assistant'; content: string }[];
  },
  onToken: (token: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const headers = await authHeaders();
  const response = await fetch(`${API_BASE}/api/ai/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(params),
    signal,
  });
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const cleaned = line.replace(/^data:\s*/, '').trim();
      if (!cleaned) continue;
      try {
        const evt = JSON.parse(cleaned);
        if (evt.error) throw new Error(evt.error);
        if (evt.token) onToken(evt.token);
      } catch (e: any) {
        if (e?.message && cleaned.includes('"error"')) throw e;
      }
    }
  }
}

export async function startCheckout(
  plan: string,
  cycle: 'monthly' | 'yearly' = 'monthly',
): Promise<{ url: string; mode: 'demo' | 'live'; provider?: string; transactionId?: string }> {
  // 1. Prefer Paddle Billing v2 (global MoR supporting Egypt creators)
  const paddle = await request<{ url: string; mode: 'demo' | 'live'; provider?: string; transactionId?: string }>(
    '/api/paddle/checkout',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan, cycle }),
    },
  ).catch(() => null);

  if (paddle && paddle.mode === 'live' && paddle.url) {
    return paddle;
  }

  // 2. Fallback to Lemon Squeezy if configured
  const ls = await request<{ url: string; mode: 'demo' | 'live'; provider?: string }>('/api/lemonsqueezy/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, cycle }),
  }).catch(() => null);

  if (ls && ls.mode === 'live' && ls.url) {
    return ls;
  }

  // 3. Fallback to Stripe
  return request('/api/stripe/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan, cycle }),
  });
}

export interface GeoPricing {
  country: string;
  countryName: string;
  currency: 'EGP' | 'EUR' | 'USD';
  symbol: string;
  isEgypt: boolean;
  prices: {
    spark: { monthly: number; yearly: number };
    flow: { monthly: number; yearly: number };
    fluent: { monthly: number; yearly: number };
    guardian: { once: number };
  };
  egyptPaymentInfo?: {
    instapay: string;
    vodafoneCash: string;
    fawry: string;
    bankAccount: string;
    whatsapp: string;
  };
}

export async function getGeoPricing(): Promise<GeoPricing> {
  return request<GeoPricing>('/api/geo/pricing');
}

export async function submitEgyptPayment(params: {
  plan: string;
  cycle: string;
  method: string;
  reference: string;
  amountEgp: number;
}): Promise<{ ok: boolean; status: string; message: string }> {
  return request('/api/geo/egypt-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function sendContactMessage(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
  website?: string;
}): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function getHealth(): Promise<{ ok: boolean; database: string; services: Record<string, boolean> }> {
  return request('/api/health');
}

export type AIExamAudioStatus = 'ready' | 'preparing' | 'failed';

export interface AIExamQuestion {
  id: string;
  /** Every section the exam generator can emit. Each one needs a label in ExamPrepWorkspace. */
  section: 'reading' | 'listening' | 'vocabulary' | 'grammar' | 'true_false' | 'writing';
  level: string;
  source?: 'curriculum' | 'podcast' | 'story' | 'ai';
  passage?: string;
  audioUrl?: string;
  audioScript?: string;
  audioStatus?: AIExamAudioStatus;
  audioError?: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  explanation: string;
  sampleAnswer?: string;
}

export interface AIExam {
  examId: string;
  title: string;
  examMode?: 'official' | 'custom';
  difficulty?: 'standard' | 'hard' | 'strict';
  level: string;
  languageCode: string;
  languageName: string;
  durationMinutes: number;
  questionCount: number;
  questions: AIExamQuestion[];
  answers?: Record<string, number | string>;
  /** Audio clips prepared at creation time, so play never waits on synthesis. */
  listeningAudio?: {
    listening: number;
    vocabulary?: number;
    reused: number;
    generated: number;
    pending?: number;
    failed: number;
  };
  generatedAt: string;
}

export interface AIExamGradeResult {
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  estimatedCefr: string;
  sections: Record<string, { total: number; scorePct: number; correct: number }>;
  results: {
    id: string;
    section: AIExamQuestion['section'];
    level: string;
    isCorrect: boolean;
    scorePct: number;
    userAnswer: number | string | null;
    correctIndex?: number;
    explanation: string;
    feedback?: string;
    sampleAnswer?: string;
    audioScript?: string;
  }[];
}

export async function generateAIExam(params: {
  level: string;
  examMode?: 'official' | 'custom';
  difficulty?: 'standard' | 'hard' | 'strict';
  languageCode: string;
  languageName: string;
  questionCount?: number;
  uiLang?: string;
}): Promise<AIExam> {
  return request<AIExam>('/api/ai/exam/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function gradeAIExam(params: {
  examId?: string;
  questions: AIExamQuestion[];
  answers: Record<string, number | string>;
  languageName: string;
  uiLang?: string;
}): Promise<AIExamGradeResult> {
  return request<AIExamGradeResult>('/api/ai/exam/grade', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function getLatestAIExam(languageCode?: string): Promise<{ exam: AIExam | null }> {
  const qs = languageCode ? `?languageCode=${encodeURIComponent(languageCode)}` : '';
  return request<{ exam: AIExam | null }>(`/api/ai/exam/latest${qs}`);
}

export async function prepareAIExamAudio(
  examId: string,
  params: { questions?: AIExamQuestion[]; languageCode?: string; finalAttempt?: boolean } = {},
): Promise<{
  examId: string;
  audioMap: Record<string, { audioUrl?: string; audioStatus?: AIExamAudioStatus; audioError?: string }>;
  summary: { listening: number; vocabulary: number; reused: number; generated: number; pending: number; failed: number };
}> {
  return request(`/api/ai/exam/${encodeURIComponent(examId)}/prepare-audio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function saveAIExamAnswers(examId: string, answers: Record<string, number | string>): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/api/ai/exam/${encodeURIComponent(examId)}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  });
}
