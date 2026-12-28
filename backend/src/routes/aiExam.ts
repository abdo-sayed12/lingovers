import { Router, type Request, type Response } from 'express';
import { enforceAIQuota, resolveUserPlan } from '../middleware/planGuard.js';
import { runWithAIFailover } from '../lib/aiFailover.js';
import { prepareExamAudio, type ExamAudioStatus } from '../lib/examAudio.js';
import { adminSupabase } from '../lib/supabase.js';

const EXAM_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'ALL'] as const;
type ExamLevel = (typeof EXAM_LEVELS)[number];

const CEFR_OFFICIAL_SPECS: Record<ExamLevel, { count: number; minutes: number }> = {
  A0: { count: 20, minutes: 25 },
  A1: { count: 25, minutes: 30 },
  A2: { count: 30, minutes: 40 },
  B1: { count: 35, minutes: 50 },
  B2: { count: 40, minutes: 60 },
  C1: { count: 45, minutes: 70 },
  C2: { count: 45, minutes: 75 },
  ALL: { count: 45, minutes: 75 },
};

/* ─── Exam sections ───
 * One list drives the generator, the grader and the labels the learner sees.
 */
export const EXAM_SECTIONS = ['reading', 'listening', 'vocabulary', 'grammar', 'true_false', 'writing'] as const;
export type ExamSection = (typeof EXAM_SECTIONS)[number];

/** What the model tends to write, mapped onto a section we can label. */
export const SECTION_ALIASES: Record<string, ExamSection> = {
  reading: 'reading',
  comprehension: 'reading',
  reading_comprehension: 'reading',
  listening: 'listening',
  listening_comprehension: 'listening',
  vocabulary: 'vocabulary',
  vocab: 'vocabulary',
  lexis: 'vocabulary',
  word_usage: 'vocabulary',
  definitions: 'vocabulary',
  grammar: 'grammar',
  syntax: 'grammar',
  grammar_vocabulary: 'grammar',
  grammar_and_vocabulary: 'grammar',
  true_false: 'true_false',
  truefalse: 'true_false',
  tf: 'true_false',
  true_or_false: 'true_false',
  writing: 'writing',
  essay: 'writing',
  free_writing: 'writing',
};

export function normalizeExamSection(raw: unknown, fallback: ExamSection): ExamSection {
  const key = String(raw ?? '')
    .toLowerCase()
    .trim()
    .replace(/[\s/\-|]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return SECTION_ALIASES[key] || fallback;
}

export interface ExamQuestion {
  id: string;
  section: ExamSection;
  level: string;
  source?: 'curriculum' | 'podcast' | 'story' | 'ai';
  passage?: string;
  audioUrl?: string;
  audioScript?: string;
  audioStatus?: ExamAudioStatus;
  audioError?: string;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  explanation: string;
  sampleAnswer?: string;
}

function sanitizePromptInput(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function parseJsonObject(raw: string): Record<string, any> {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const slice = firstBrace !== -1 && lastBrace > firstBrace ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
  return JSON.parse(slice);
}

function clampScore(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(100, Math.round(numeric))) : 0;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Strips answer keys and hidden transcripts before sending an in-progress exam
 * to the browser so learners cannot inspect correctIndex in DevTools.
 * Only used when the exam is persisted in public.ai_exams for server-side grading.
 */
export function stripExamSecrets(questions: ExamQuestion[]): Omit<ExamQuestion, 'correctIndex' | 'sampleAnswer'>[] {
  return questions.map((q) => {
    const { correctIndex: _ci, sampleAnswer: _sa, ...safe } = q;
    return {
      ...safe,
      explanation: '',
    };
  });
}

/**
 * Converts a raw row from public.curriculum_exercises into a clear, properly
 * labelled ExamQuestion so learners never see a bare word like "time" under
 * the Grammar badge without instructions.
 */
export function formatCurriculumExercise(
  ex: { id: string; kind?: string; instruction?: string; prompt?: string; answer?: string; options?: unknown },
  meta: { level: string; title: string },
  uiLang: string,
): ExamQuestion | null {
  const opts = Array.isArray(ex.options) ? ex.options.map((o: any) => String(o || '').trim()).filter(Boolean) : [];
  const ans = String(ex.answer || '').trim();
  const ansIdx = opts.findIndex((o) => o.toLowerCase() === ans.toLowerCase());
  const rawPrompt = String(ex.prompt || '').trim();
  if (!rawPrompt || opts.length < 2 || ansIdx === -1) return null;

  const instr = String(ex.instruction || ex.kind || '').toLowerCase().trim();
  const isAr = uiLang === 'ar';

  let section: ExamSection = 'grammar';
  let formattedPrompt = rawPrompt;
  let audioScript: string | undefined;

  if (instr === 'choose_meaning') {
    section = 'vocabulary';
    audioScript = rawPrompt;
    formattedPrompt = isAr
      ? `اختر المعنى الصحيح للكلمة: "${rawPrompt}"`
      : `Choose the correct meaning of "${rawPrompt}":`;
  } else if (instr === 'choose_word') {
    section = 'vocabulary';
    audioScript = opts[ansIdx];
    formattedPrompt = isAr
      ? `اختر الكلمة التي تطابق المعنى التالي: "${rawPrompt}"`
      : `Choose the word that matches this meaning: "${rawPrompt}"`;
  } else if (instr === 'fill_blank' || rawPrompt.includes('＿') || rawPrompt.includes('___')) {
    section = 'grammar';
    formattedPrompt = isAr
      ? `أكمل الفراغ بالكلمة الصحيحة: ${rawPrompt}`
      : `Complete the sentence: ${rawPrompt}`;
  }

  return {
    id: `cur_${ex.id}`,
    section,
    level: meta.level.toUpperCase(),
    source: 'curriculum',
    audioScript,
    prompt: formattedPrompt,
    options: opts.slice(0, 4),
    correctIndex: ansIdx,
    explanation: isAr
      ? `الإجابة الصحيحة هي "${opts[ansIdx]}" (من منهج ${meta.title || meta.level}).`
      : `The correct answer is "${opts[ansIdx]}" (from curriculum unit: ${meta.title || meta.level}).`,
  };
}

function sanitizeBatchQuestions(
  rawQuestions: any[],
  defaultLevel: string,
  defaultSection: ExamQuestion['section'],
  source: ExamQuestion['source'],
  sharedPassage?: string,
  sharedAudioUrl?: string,
  sharedAudioScript?: string,
): ExamQuestion[] {
  if (!Array.isArray(rawQuestions)) return [];
  return rawQuestions
    .map((q: any, idx: number) => {
      const section = normalizeExamSection(q?.section, defaultSection);
      const options =
        section === 'writing'
          ? undefined
          : Array.isArray(q?.options)
            ? q.options.slice(0, 4).map((o: any) => String(o || '').trim()).filter(Boolean)
            : undefined;
      const correctIndex =
        section === 'writing' || !options?.length
          ? undefined
          : Math.max(0, Math.min(options.length - 1, Number(q?.correctIndex) || 0));
      return {
        id: `q_${source}_${Date.now()}_${idx}`,
        section,
        level: String(q?.level || defaultLevel).toUpperCase(),
        source,
        passage: section === 'reading' ? String(q?.passage || sharedPassage || '').trim() || undefined : undefined,
        audioUrl: section === 'listening' ? sharedAudioUrl || undefined : undefined,
        audioScript: section === 'listening' ? String(q?.audioScript || sharedAudioScript || '').trim() || undefined : undefined,
        prompt: String(q?.prompt || '').trim(),
        options,
        correctIndex,
        explanation: String(q?.explanation || '').trim(),
        sampleAnswer: section === 'writing' && q?.sampleAnswer ? String(q.sampleAnswer).trim() : undefined,
      };
    })
    .filter((q) => q.prompt.length > 0 && (q.section === 'writing' || (q.options && q.options.length >= 2)));
}

const router = Router();

router.post('/generate', enforceAIQuota, async (req: Request, res: Response) => {
  const rawLevel = String(req.body?.level || 'B1').toUpperCase();
  const level: ExamLevel = EXAM_LEVELS.includes(rawLevel as ExamLevel) ? (rawLevel as ExamLevel) : 'B1';
  const examMode = req.body?.examMode === 'custom' ? 'custom' : 'official';
  const difficulty = (['standard', 'hard', 'strict'].includes(req.body?.difficulty)
    ? req.body.difficulty
    : 'hard') as 'standard' | 'hard' | 'strict';
  const languageName = sanitizePromptInput(req.body?.languageName, 40) || 'English';
  const languageCode = sanitizePromptInput(req.body?.languageCode, 10) || 'en';
  const uiLang = sanitizePromptInput(req.body?.uiLang, 10) || 'ar';
  const isComprehensive = level === 'ALL';

  const officialSpec = CEFR_OFFICIAL_SPECS[level];
  const targetCount =
    examMode === 'official'
      ? officialSpec.count
      : Math.max(15, Math.min(45, Number(req.body?.questionCount) || 20));
  const durationMinutes =
    examMode === 'official'
      ? officialSpec.minutes
      : Math.max(18, Math.round(targetCount * (difficulty === 'strict' ? 1.5 : 1.35)));

  const dbLevelFilter = isComprehensive ? null : level === 'C2' ? 'C1' : level;
  const explainLang = uiLang === 'ar' ? 'Arabic' : 'English';
  const difficultyInstruction =
    difficulty === 'strict'
      ? 'Make distractors subtle, academic, and exam-grade (IELTS/DELF/Goethe/DELE style). Avoid obvious wrong options.'
      : difficulty === 'hard'
        ? 'Make questions challenging and realistic with plausible distractors that test true comprehension and grammar mastery.'
        : 'Use clear CEFR-calibrated questions with balanced distractors.';

  // 1. Pull real curriculum content (stories, podcasts with real MP3 audio, and curriculum_exercises)
  let storyPassage = '';
  let storyTitle = '';
  let podcastAudioUrl = '';
  let podcastTranscript = '';
  let podcastTitle = '';
  const podcastQuizQuestions: ExamQuestion[] = [];
  const curriculumQuestions: ExamQuestion[] = [];

  if (adminSupabase) {
    try {
      const storyQuery = adminSupabase
        .from('stories')
        .select('title, level, chapters')
        .eq('language_code', languageCode)
        .eq('is_published', true);
      if (dbLevelFilter) storyQuery.eq('level', dbLevelFilter);

      const podcastQuery = adminSupabase
        .from('podcasts')
        .select('title, level, audio_url, transcript, quiz')
        .eq('language_code', languageCode)
        .eq('is_published', true);
      if (dbLevelFilter) podcastQuery.eq('level', dbLevelFilter);

      const unitQuery = adminSupabase
        .from('curriculum_units')
        .select('id, cefr_level, title')
        .eq('language_code', languageCode)
        .eq('is_published', true);
      if (dbLevelFilter) unitQuery.eq('cefr_level', dbLevelFilter);

      const [{ data: stories }, { data: podcasts }, { data: units }] = await Promise.all([
        storyQuery.limit(12),
        podcastQuery.limit(12),
        unitQuery.limit(24),
      ]);

      const validStories = (stories || []).filter((s: any) => Array.isArray(s.chapters) && s.chapters.length > 0);
      if (validStories.length > 0) {
        const picked = validStories[Math.floor(Math.random() * validStories.length)];
        storyTitle = String(picked.title || '');
        const text = picked.chapters
          .map((ch: any) => String(ch?.content || ''))
          .join('\n\n')
          .trim();
        storyPassage = text.slice(0, 1100);
      }

      const voicedPodcasts = (podcasts || []).filter((p: any) => p.audio_url);
      const podPool = voicedPodcasts.length > 0 ? voicedPodcasts : podcasts || [];
      if (podPool.length > 0) {
        const pickedPod = podPool[Math.floor(Math.random() * podPool.length)];
        podcastTitle = String(pickedPod.title || '');
        podcastAudioUrl = String(pickedPod.audio_url || '');
        if (Array.isArray(pickedPod.transcript)) {
          podcastTranscript = pickedPod.transcript
            .map((line: any) => (typeof line === 'string' ? line : `${line?.speaker ? `${line.speaker}: ` : ''}${line?.text || ''}`))
            .join(' ')
            .slice(0, 900);
        } else if (typeof pickedPod.transcript === 'string') {
          podcastTranscript = pickedPod.transcript.slice(0, 900);
        }
        if (Array.isArray(pickedPod.quiz)) {
          for (const item of pickedPod.quiz.slice(0, 4)) {
            if (item?.question && Array.isArray(item?.options) && item.options.length >= 2) {
              podcastQuizQuestions.push({
                id: `pod_${podcastQuizQuestions.length + 1}`,
                section: 'listening',
                level: String(pickedPod.level || level).toUpperCase(),
                source: 'podcast',
                audioUrl: podcastAudioUrl || undefined,
                audioScript: podcastTranscript || undefined,
                prompt: String(item.question),
                options: item.options.slice(0, 4).map(String),
                correctIndex: Math.max(0, Math.min(item.options.length - 1, Number(item.answer ?? item.correctIndex ?? 0))),
                explanation: String(item.explanation || (uiLang === 'ar' ? `من حلقة الاستماع المعتمدة: ${podcastTitle}` : `From curriculum audio: ${podcastTitle}`)),
              });
            }
          }
        }
      }

      if (units && units.length > 0) {
        const unitMap = new Map<string, { level: string; title: string }>(
          units.map((u: any) => [u.id, { level: String(u.cefr_level || level), title: String(u.title || '') }]),
        );
        const unitIds = shuffleArray(units.map((u: any) => u.id)).slice(0, 12);
        const { data: exercises } = await adminSupabase
          .from('curriculum_exercises')
          .select('id, unit_id, kind, instruction, prompt, answer, options')
          .in('unit_id', unitIds)
          .limit(120);

        for (const ex of shuffleArray(exercises || [])) {
          const meta = unitMap.get(ex.unit_id) || { level, title: level };
          const formatted = formatCurriculumExercise(ex, meta, uiLang);
          if (formatted) curriculumQuestions.push(formatted);
        }
      }
    } catch (err) {
      console.warn('[AI Exam] Curriculum fetch warning:', (err as any)?.message);
    }
  }

  // 2. Plan exact section counts to hit targetCount (15..45)
  const writingTarget = targetCount >= 35 ? 3 : targetCount >= 22 ? 2 : 1;
  const readingTarget = Math.max(4, Math.round(targetCount * 0.22));
  const listeningTarget = Math.max(4, Math.round(targetCount * 0.2));
  const grammarTarget = Math.max(5, targetCount - readingTarget - listeningTarget - writingTarget);

  const pickedCurriculum = curriculumQuestions.slice(0, Math.min(curriculumQuestions.length, Math.floor(grammarTarget * 0.5)));
  const aiGrammarNeeded = Math.max(4, grammarTarget - pickedCurriculum.length);
  const aiListeningNeeded = Math.max(2, listeningTarget - podcastQuizQuestions.length);

  const levelDesc = isComprehensive ? 'Progressive CEFR mix spanning A0, A1, A2, B1, B2, C1, and C2' : `CEFR level ${level}`;

  const batchReadingListening = runWithAIFailover(
    `You are an official CEFR ${languageName} exam board writer. Return ONLY valid JSON: {"questions":[{"section":"reading"|"listening","level":"${isComprehensive ? 'B1' : level}","passage":"...","audioScript":"...","prompt":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"in ${explainLang}"}]}
Rules:
- Generate EXACTLY ${readingTarget} "reading" questions${storyPassage ? ` based strictly on the provided ${languageName} story excerpt (reuse it in passage)` : ` based on a rich 120-word ${languageName} passage you write`}.
- Generate EXACTLY ${aiListeningNeeded} "listening" questions, each with a natural 45-70 word spoken ${languageName} "audioScript" (realistic dialogue or announcement).
- ${difficultyInstruction}
- Target: ${levelDesc}. Every correctIndex MUST be 0..3 and 100% accurate.`,
    [],
    storyPassage
      ? `Story title: "${storyTitle}"\nExcerpt:\n${storyPassage}\n\nGenerate ${readingTarget} reading + ${aiListeningNeeded} listening questions in ${languageName}.`
      : `Generate ${readingTarget} reading + ${aiListeningNeeded} listening questions in ${languageName} for ${levelDesc}.`,
    0.45,
    true,
  );

  const grammarBatch1Count = Math.min(12, aiGrammarNeeded);
  const grammarBatch2Count = Math.max(0, aiGrammarNeeded - grammarBatch1Count);

  const batchGrammar1 = runWithAIFailover(
    `You are an official CEFR ${languageName} exam writer. Return ONLY valid JSON: {"questions":[{"section":"grammar"|"vocabulary"|"true_false","level":"${isComprehensive ? 'B1' : level}","prompt":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"in ${explainLang}"}]}
Generate EXACTLY ${grammarBatch1Count} diverse questions in ${languageName} for ${levelDesc}: mix grammar and syntax, vocabulary and word usage (a target word or sentence with four definitions, synonyms or gap fills), and true/false statements (options exactly ["True","False"]).
${difficultyInstruction}
Do not repeat questions. Every correctIndex must be 0..3 and unambiguously correct.`,
    [],
    `Generate ${grammarBatch1Count} ${difficulty} CEFR grammar & vocabulary questions in ${languageName}.`,
    0.5,
    true,
  );

  const batchWritingAndExtra = runWithAIFailover(
    `You are an official CEFR ${languageName} examiner. Return ONLY valid JSON: {"questions":[{"section":"grammar"|"vocabulary"|"true_false"|"writing","level":"${isComprehensive ? 'B2' : level}","prompt":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"in ${explainLang}","sampleAnswer":"for writing only"}]}
Generate EXACTLY ${writingTarget} "writing" prompt(s) (omit options/correctIndex, include high-band sampleAnswer in ${languageName}) AND ${grammarBatch2Count} additional distinct "grammar", "vocabulary" or "true_false" MCQ questions in ${languageName} for ${levelDesc}.
${difficultyInstruction}`,
    [],
    `Generate ${writingTarget} writing tasks and ${grammarBatch2Count} grammar/vocabulary MCQ questions in ${languageName}.`,
    0.5,
    true,
  );

  const [resRL, resG1, resWE] = await Promise.all([batchReadingListening, batchGrammar1, batchWritingAndExtra]);

  const readingQs: ExamQuestion[] = [];
  const listeningQs: ExamQuestion[] = [...podcastQuizQuestions];
  const grammarQs: ExamQuestion[] = [...pickedCurriculum];
  const writingQs: ExamQuestion[] = [];

  if (resRL.provider !== 'standby') {
    try {
      const p = parseJsonObject(resRL.reply);
      const items = sanitizeBatchQuestions(p?.questions || [], isComprehensive ? 'B1' : level, 'reading', 'ai', storyPassage || undefined);
      for (const q of items) {
        if (q.section === 'listening') listeningQs.push(q);
        else readingQs.push(q);
      }
    } catch { /* ignore */ }
  }
  if (resG1.provider !== 'standby') {
    try {
      const p = parseJsonObject(resG1.reply);
      grammarQs.push(...sanitizeBatchQuestions(p?.questions || [], isComprehensive ? 'B1' : level, 'grammar', 'ai'));
    } catch { /* ignore */ }
  }
  if (resWE.provider !== 'standby') {
    try {
      const p = parseJsonObject(resWE.reply);
      const items = sanitizeBatchQuestions(p?.questions || [], isComprehensive ? 'B2' : level, 'grammar', 'ai');
      for (const q of items) {
        if (q.section === 'writing') writingQs.push(q);
        else grammarQs.push(q);
      }
    } catch { /* ignore */ }
  }

  let combined: ExamQuestion[] = [
    ...readingQs.slice(0, readingTarget),
    ...listeningQs.slice(0, listeningTarget),
    ...grammarQs.slice(0, grammarTarget),
    ...writingQs.slice(0, writingTarget),
  ];

  const usedPrompts = new Set(combined.map((q) => q.prompt.toLowerCase()));
  const leftoverPool = [...curriculumQuestions, ...grammarQs, ...readingQs, ...listeningQs];
  for (const extra of leftoverPool) {
    if (combined.length >= targetCount) break;
    if (!usedPrompts.has(extra.prompt.toLowerCase())) {
      usedPrompts.add(extra.prompt.toLowerCase());
      combined.push(extra);
    }
  }

  if (combined.length < targetCount) {
    const missing = targetCount - combined.length;
    const topUp = await runWithAIFailover(
      `Return ONLY valid JSON: {"questions":[{"section":"grammar"|"vocabulary"|"true_false","level":"${isComprehensive ? 'B1' : level}","prompt":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"in ${explainLang}"}]}
Generate EXACTLY ${missing} new, unique ${difficulty} ${languageName} grammar, vocabulary and true/false questions for ${levelDesc}.`,
      [],
      `Generate ${missing} more unique ${languageName} exam questions.`,
      0.55,
      true,
    );
    if (topUp.provider !== 'standby') {
      try {
        const p = parseJsonObject(topUp.reply);
        const extras = sanitizeBatchQuestions(p?.questions || [], isComprehensive ? 'B1' : level, 'grammar', 'ai');
        for (const extra of extras) {
          if (combined.length >= targetCount) break;
          if (!usedPrompts.has(extra.prompt.toLowerCase())) {
            usedPrompts.add(extra.prompt.toLowerCase());
            combined.push(extra);
          }
        }
      } catch { /* ignore */ }
    }
  }

  const sectionRank: Record<ExamSection, number> = {
    reading: 0,
    listening: 1,
    vocabulary: 2,
    grammar: 3,
    true_false: 4,
    writing: 5,
  };
  combined = combined
    .slice(0, targetCount)
    .sort((a, b) => sectionRank[a.section] - sectionRank[b.section])
    .map((q, idx) => ({ ...q, id: `q${idx + 1}` }));

  if (combined.length < 4) {
    res.status(503).json({
      error: uiLang === 'ar'
        ? 'تعذر توليد الامتحان حالياً. جرب تاني بعد لحظة.'
        : 'Could not generate the exam right now. Please try again in a moment.',
    });
    return;
  }

  let listeningAudio = { listening: 0, vocabulary: 0, reused: 0, generated: 0, pending: 0, failed: 0 };
  try {
    listeningAudio = await prepareExamAudio(combined, languageCode, {
      budgetMs: 12_000,
      includeVocabulary: true,
    });
  } catch (error: any) {
    console.warn('[AI Exam] Audio preparation warning:', error?.message);
  }

  const examId = `exam_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const title =
    examMode === 'official'
      ? uiLang === 'ar'
        ? `امتحان ${languageName} الرسمي — ${isComprehensive ? 'شامل (A0–C2)' : `المستوى ${level}`} (CEFR)`
        : `Official CEFR ${languageName} Exam — ${isComprehensive ? 'Comprehensive (A0–C2)' : `Level ${level}`}`
      : uiLang === 'ar'
        ? `امتحان ${languageName} مخصص — ${isComprehensive ? 'شامل' : level} (${combined.length} سؤال)`
        : `Custom ${languageName} Exam — ${isComprehensive ? 'All Levels' : level} (${combined.length} Questions)`;

  const userId = (res.locals.supabaseUser as { id?: string } | undefined)?.id;
  let persisted = false;
  if (adminSupabase && userId) {
    try {
      const { error: insertErr } = await adminSupabase.from('ai_exams').insert({
        id: examId,
        user_id: userId,
        language_code: languageCode,
        language_name: languageName,
        level,
        exam_mode: examMode,
        difficulty,
        title,
        duration_minutes: durationMinutes,
        questions: combined,
        answers: {},
        status: 'in_progress',
      });
      persisted = !insertErr;
    } catch (err: any) {
      console.warn('[AI Exam] Persist exam warning:', err?.message);
    }
  }

  // When persisted in DB, never expose correctIndex / sampleAnswer / explanation to the client before submit.
  const clientQuestions = persisted ? stripExamSecrets(combined) : combined;

  res.json({
    examId,
    title,
    examMode,
    difficulty,
    level,
    languageCode,
    languageName,
    durationMinutes,
    questionCount: combined.length,
    questions: clientQuestions,
    listeningAudio,
    generatedAt: new Date().toISOString(),
  });
});

router.get('/latest', async (req: Request, res: Response) => {
  const userId = (res.locals.supabaseUser as { id?: string } | undefined)?.id;
  if (!adminSupabase || !userId) {
    res.json({ exam: null });
    return;
  }
  const languageCode = sanitizePromptInput(req.query?.languageCode, 10);
  try {
    let query = adminSupabase
      .from('ai_exams')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'in_progress')
      .order('created_at', { ascending: false })
      .limit(1);
    if (languageCode) query = query.eq('language_code', languageCode);
    const { data, error } = await query;
    if (error || !data?.length) {
      res.json({ exam: null });
      return;
    }
    const row: any = data[0];
    const storedQuestions = Array.isArray(row.questions) ? (row.questions as ExamQuestion[]) : [];
    res.json({
      exam: {
        examId: row.id,
        title: row.title,
        examMode: row.exam_mode,
        difficulty: row.difficulty,
        level: row.level,
        languageCode: row.language_code,
        languageName: row.language_name,
        durationMinutes: row.duration_minutes,
        questionCount: storedQuestions.length,
        questions: stripExamSecrets(storedQuestions),
        answers: row.answers || {},
        generatedAt: row.created_at,
      },
    });
  } catch (err: any) {
    console.warn('[AI Exam] Load latest failed:', err?.message);
    res.json({ exam: null });
  }
});

router.post('/:examId/prepare-audio', async (req: Request, res: Response) => {
  const userId = (res.locals.supabaseUser as { id?: string } | undefined)?.id;
  const examId = sanitizePromptInput(req.params?.examId, 80);
  const finalAttempt = Boolean(req.body?.finalAttempt);

  if (!examId) {
    res.status(400).json({ error: 'examId is required.' });
    return;
  }

  let questions: ExamQuestion[] = [];
  let languageCode = sanitizePromptInput(req.body?.languageCode, 10) || 'en';
  let persisted = false;

  if (adminSupabase && userId) {
    const { data: row } = await adminSupabase
      .from('ai_exams')
      .select('questions, language_code')
      .eq('id', examId)
      .eq('user_id', userId)
      .maybeSingle();
    if (row && Array.isArray(row.questions)) {
      questions = row.questions as ExamQuestion[];
      languageCode = String(row.language_code || languageCode);
      persisted = true;
    }
  }

  if (!questions.length && Array.isArray(req.body?.questions)) {
    questions = req.body.questions as ExamQuestion[];
  }

  if (!questions.length) {
    res.status(404).json({ error: 'Exam not found.' });
    return;
  }

  for (const q of questions) {
    if (!q.audioUrl && (q.section === 'listening' || q.section === 'vocabulary')) {
      q.audioStatus = 'preparing';
      q.audioError = undefined;
    }
  }

  const summary = await prepareExamAudio(questions, languageCode, {
    budgetMs: 22_000,
    concurrency: 4,
    includeVocabulary: true,
    markTimeoutAsFailed: finalAttempt,
  });

  if (persisted && adminSupabase && userId) {
    await adminSupabase
      .from('ai_exams')
      .update({ questions, updated_at: new Date().toISOString() })
      .eq('id', examId)
      .eq('user_id', userId);
  }

  const audioMap: Record<string, { audioUrl?: string; audioStatus?: ExamAudioStatus; audioError?: string }> = {};
  for (const q of questions) {
    if (q.section === 'listening' || q.section === 'vocabulary') {
      audioMap[q.id] = {
        audioUrl: q.audioUrl,
        audioStatus: q.audioStatus,
        audioError: q.audioError,
      };
    }
  }

  res.json({ examId, audioMap, summary });
});

router.post('/:examId/answers', async (req: Request, res: Response) => {
  const userId = (res.locals.supabaseUser as { id?: string } | undefined)?.id;
  const examId = sanitizePromptInput(req.params?.examId, 80);
  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : null;
  if (!adminSupabase || !userId || !examId || !answers) {
    res.json({ ok: false });
    return;
  }
  await adminSupabase
    .from('ai_exams')
    .update({ answers, updated_at: new Date().toISOString() })
    .eq('id', examId)
    .eq('user_id', userId);
  res.json({ ok: true });
});

/**
 * POST /api/ai/exam/grade
 * Grades strictly against the server-stored public.ai_exams answer key when
 * examId is persisted (preventing client tampering of correctIndex), caps AI
 * writing grading to 3 tasks per exam, and requires a paid plan for AI writing
 * evaluation so Spark accounts cannot abuse /exam/grade for free LLM calls.
 */
router.post('/grade', async (req: Request, res: Response) => {
  const examId = sanitizePromptInput(req.body?.examId, 80);
  const userId = (res.locals.supabaseUser as { id?: string } | undefined)?.id;
  const answers = (req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {}) as Record<
    string,
    number | string
  >;
  const languageName = sanitizePromptInput(req.body?.languageName, 40) || 'English';
  const uiLang = sanitizePromptInput(req.body?.uiLang, 10) || 'ar';

  let questions: ExamQuestion[] = [];
  if (adminSupabase && userId && examId) {
    const { data: row } = await adminSupabase
      .from('ai_exams')
      .select('questions')
      .eq('id', examId)
      .eq('user_id', userId)
      .maybeSingle();
    if (row && Array.isArray(row.questions)) {
      questions = row.questions as ExamQuestion[];
    }
  }

  // Fallback only for non-persisted dev exams (capped at 45 questions)
  if (!questions.length && Array.isArray(req.body?.questions)) {
    questions = (req.body.questions as ExamQuestion[]).slice(0, 45);
  }

  if (!questions.length) {
    res.status(400).json({ error: 'No exam questions provided.' });
    return;
  }

  const userPlan = await resolveUserPlan(req);
  const canUseAIWritingGrader = userPlan !== 'spark';
  let writingAiCallsUsed = 0;
  const MAX_WRITING_AI_CALLS = 3;

  const results: {
    id: string;
    section: ExamQuestion['section'];
    level: string;
    isCorrect: boolean;
    scorePct: number;
    userAnswer: number | string | null;
    correctIndex?: number;
    explanation: string;
    feedback?: string;
    sampleAnswer?: string;
    audioScript?: string;
  }[] = [];

  for (const q of questions) {
    const userAns = answers[q.id] ?? null;

    if (q.section !== 'writing') {
      const answered = typeof userAns === 'number' && Number.isFinite(userAns);
      const isCorrect = answered && userAns === q.correctIndex;
      results.push({
        id: q.id,
        section: q.section,
        level: q.level,
        isCorrect,
        scorePct: isCorrect ? 100 : 0,
        userAnswer: answered ? userAns : null,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        audioScript: q.audioScript,
      });
    } else {
      const text = typeof userAns === 'string' ? userAns.trim() : '';
      if (text.length < 8) {
        results.push({
          id: q.id,
          section: 'writing',
          level: q.level,
          isCorrect: false,
          scorePct: 0,
          userAnswer: text || null,
          explanation: q.explanation,
          feedback: uiLang === 'ar' ? 'لم تكتب إجابة كافية لهذا السؤال.' : 'No sufficient written response was submitted.',
          sampleAnswer: q.sampleAnswer,
        });
      } else {
        let scorePct = 65;
        let feedback =
          uiLang === 'ar'
            ? 'إجابة جيدة! قارنها بالإجابة النموذجية لتحسين الصياغة.'
            : 'Good effort! Compare with the model answer to refine phrasing.';

        if (canUseAIWritingGrader && writingAiCallsUsed < MAX_WRITING_AI_CALLS) {
          writingAiCallsUsed += 1;
          const aiRes = await runWithAIFailover(
            `You are a fair, accurate CEFR ${languageName} examiner grading a short writing answer. Return ONLY valid JSON: {"score": number 0-100, "feedback": "2-3 concise sentences in ${uiLang === 'ar' ? 'Arabic' : 'English'} highlighting strengths and exact corrections"}.`,
            [],
            `Prompt (${q.level}): ${q.prompt}\nModel answer: ${q.sampleAnswer || 'N/A'}\nStudent wrote: ${text.slice(0, 1500)}`,
            0.25,
            true,
          );
          if (aiRes.provider !== 'standby') {
            try {
              const parsed = parseJsonObject(aiRes.reply);
              scorePct = clampScore(parsed.score);
              if (typeof parsed.feedback === 'string' && parsed.feedback.trim()) {
                feedback = parsed.feedback.trim().slice(0, 500);
              }
            } catch {
              // keep deterministic fallback
            }
          }
        }

        results.push({
          id: q.id,
          section: 'writing',
          level: q.level,
          isCorrect: scorePct >= 60,
          scorePct,
          userAnswer: text,
          explanation: q.explanation,
          feedback,
          sampleAnswer: q.sampleAnswer,
        });
      }
    }
  }

  const totalScore = Math.round(results.reduce((sum, r) => sum + r.scorePct, 0) / Math.max(1, results.length));
  const correctCount = results.filter((r) => r.isCorrect).length;
  const sections: Record<string, { total: number; scorePct: number; correct: number }> = {};
  const sectionOrder = (section: string) => {
    const index = (EXAM_SECTIONS as readonly string[]).indexOf(section);
    return index === -1 ? EXAM_SECTIONS.length : index;
  };
  const gradedSections = [...new Set(results.map((r) => r.section))].sort(
    (a, b) => sectionOrder(a) - sectionOrder(b),
  );
  for (const sec of gradedSections) {
    const items = results.filter((r) => r.section === sec);
    if (items.length > 0) {
      sections[sec] = {
        total: items.length,
        correct: items.filter((r) => r.isCorrect).length,
        scorePct: Math.round(items.reduce((s, r) => s + r.scorePct, 0) / items.length),
      };
    }
  }
  const estimatedCefr =
    totalScore >= 92 ? 'C2' : totalScore >= 82 ? 'C1' : totalScore >= 70 ? 'B2' : totalScore >= 55 ? 'B1' : totalScore >= 40 ? 'A2' : totalScore >= 22 ? 'A1' : 'A0';

  const gradePayload = {
    totalScore,
    correctCount,
    totalQuestions: results.length,
    estimatedCefr,
    sections,
    results,
  };

  if (adminSupabase && userId && examId) {
    try {
      await adminSupabase
        .from('ai_exams')
        .update({
          answers,
          grade_result: gradePayload,
          status: 'graded',
          updated_at: new Date().toISOString(),
        })
        .eq('id', examId)
        .eq('user_id', userId);
    } catch (err: any) {
      console.warn('[AI Exam] Persist grade warning:', err?.message);
    }
  }

  res.json(gradePayload);
});

export default router;
