import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { requireSupabaseAuth } from '../middleware/supabaseAuth.js';
import { getAIProvidersStatus, runWithAIFailover } from '../lib/aiFailover.js';
import { CHAT_MODEL, WHISPER_MODEL, hasOpenAI, openai } from '../lib/openai.js';

const router = Router();
router.use(requireSupabaseAuth);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const;
type CEFR = (typeof LEVELS)[number];

type Suggestion = {
  type: string;
  label: string;
  issue: string;
  before: string;
  after: string;
  color: 'amber' | 'teal' | 'indigo';
};

type WritingResult = {
  score: number;
  cefr: string;
  suggestions: Suggestion[];
  engine: 'rules' | 'openai';
  summary: string;
};

function parseJsonObject(raw: string): Record<string, any> {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

function clampScore(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(100, Math.round(numeric))) : 0;
}

export function analyzeWithRules(text: string): WritingResult {
  const suggestions: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (type: string, label: string, issue: string, before: string, after: string, color: Suggestion['color']) => {
    if (!before || before === after || !text.includes(before)) return;
    const key = `${label}:${before}`;
    if (seen.has(key) || suggestions.length >= 6) return;
    seen.add(key);
    suggestions.push({ type, label, issue, before, after, color });
  };

  for (const match of text.matchAll(/\bdiscussing\s+about\b/gi)) {
    add('Grammar', 'Redundant preposition', "Use 'discussing' directly; it does not need 'about'.", match[0], 'discussing', 'amber');
  }
  for (const match of text.matchAll(/\bvery\s+big\s+impact\b/gi)) {
    add('Vocabulary', 'Stronger word choice', "Replace 'very big impact' with a more precise academic phrase.", match[0], 'profound impact', 'teal');
  }
  const stronger: Record<string, string> = {
    'very important': 'essential', 'very good': 'excellent', 'very bad': 'terrible', 'very happy': 'delighted',
    'very tired': 'exhausted', 'very small': 'tiny', 'very big': 'enormous', 'very angry': 'furious',
    'very interesting': 'fascinating', 'very difficult': 'challenging', 'very easy': 'straightforward',
  };
  for (const [phrase, replacement] of Object.entries(stronger)) {
    const pattern = new RegExp(`\\b${phrase.replace(' ', '\\s+')}\\b`, 'gi');
    for (const match of text.matchAll(pattern)) {
      if (match[0].toLowerCase() === 'very big' && /very\s+big\s+impact/i.test(text)) continue;
      add('Vocabulary', 'Precise vocabulary', `Try '${replacement}' instead of '${match[0]}'.`, match[0], replacement, 'teal');
    }
  }
  for (const match of text.matchAll(/\b(in order to|due to the fact that)\b/gi)) {
    const replacement = match[0].toLowerCase() === 'in order to' ? 'to' : 'because';
    add('Clarity', 'Wordy phrase', 'A shorter expression is clearer in an essay.', match[0], replacement, 'indigo');
  }
  const contractions: Record<string, string> = {
    "don't": 'do not', "doesn't": 'does not', "can't": 'cannot', "won't": 'will not',
    "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "couldn't": 'could not', "shouldn't": 'should not',
  };
  for (const [contraction, expanded] of Object.entries(contractions)) {
    const pattern = new RegExp(`\\b${contraction.replace("'", "'")}\\b`, 'gi');
    for (const match of text.matchAll(pattern)) {
      add('Style', 'Formal tone', `In formal writing, write '${expanded}' in full.`, match[0], expanded, 'indigo');
    }
  }
  for (const match of text.matchAll(/\b([A-Za-z]+)\s+\1\b/gi)) {
    add('Grammar', 'Repeated word', `The word '${match[1]}' appears twice in a row.`, match[0], match[1], 'amber');
  }

  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  const sentences = text.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
  const wordCount = words.length;
  const averageSentence = sentences.length ? wordCount / sentences.length : 0;
  const uniqueRatio = wordCount ? new Set(words).size / wordCount : 0;
  let score = 52;
  score += Math.min(18, (wordCount / 120) * 18);
  score += averageSentence >= 10 && averageSentence <= 24 ? 12 : averageSentence > 0 ? 6 : 0;
  score += uniqueRatio >= 0.45 ? 10 : uniqueRatio >= 0.3 ? 6 : 2;
  score += sentences.length >= 4 ? 8 : Math.min(8, sentences.length * 2);
  score -= Math.min(16, suggestions.length * 4);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const cefr = score >= 88 ? 'C1' : score >= 72 ? 'B2' : score >= 55 ? 'B1' : score >= 35 ? 'A2' : score >= 18 ? 'A1' : 'A0';

  return {
    score,
    cefr,
    suggestions,
    engine: 'rules',
    summary: suggestions.length
      ? `${suggestions.length} targeted ${suggestions.length === 1 ? 'improvement' : 'improvements'} found.`
      : 'Clean draft! No common grammar/style issues detected.',
  };
}

function normalizeSuggestions(raw: any): Suggestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 8)
    .map((item) => ({
      type: String(item?.type || 'Style').slice(0, 30),
      label: String(item?.label || 'Suggestion').slice(0, 60),
      issue: String(item?.issue || '').slice(0, 500),
      before: String(item?.before || ''),
      after: String(item?.after || ''),
      color: (['amber', 'teal', 'indigo'].includes(item?.color) ? item.color : 'indigo') as Suggestion['color'],
    }))
    .filter((item) => item.before && item.after && item.before !== item.after);
}

function buildLocalStudyPlan(params: {
  level: CEFR;
  languageName: string;
  goal: string;
  dailyMinutes: number;
  fullJourney?: boolean;
}) {
  const { level, languageName, goal, dailyMinutes, fullJourney } = params;
  const idx = LEVELS.indexOf(level);
  const nextLevel = LEVELS[Math.min(LEVELS.length - 1, idx + 1)];

  const levelFocus: Record<CEFR, { skills: string[]; weeks: { week: number; title: string; focus: string; tasks: string[] }[] }> = {
    A0: {
      skills: ['Core Vocabulary (300 words)', 'Pronunciation & Sounds', 'Simple Sentences'],
      weeks: [
        { week: 1, title: 'Foundations & Greetings', focus: 'Alphabet, sounds, and self-introduction', tasks: ['Complete CEFR A0 Unit 1', 'Read "The Red Balloon" or starter story', 'Save 15 core words to your deck'] },
        { week: 2, title: 'Everyday Objects & Present Simple', focus: 'Articles, basic nouns, and simple questions', tasks: ['Complete CEFR A0 Unit 2', 'Practice 5 speaking sentences out loud', 'Write 5 sentences about your room'] },
        { week: 3, title: 'Time, Days & Polite Requests', focus: 'Numbers, days of the week, ordering food', tasks: ['Complete CEFR A0 Unit 3', 'Listen to Episode 8 at 0.8x speed', 'Review saved vocabulary deck'] },
        { week: 4, title: 'A0 → A1 Bridge', focus: 'Consolidate basics and move to A1', tasks: ['Retake the Placement Test', 'Try Café Waiter AI Roleplay', 'Start your first A1 story'] },
      ],
    },
    A1: {
      skills: ['Daily Routines', 'Listening Comprehension', 'Past Simple Basics'],
      weeks: [
        { week: 1, title: 'Daily Routines & Habits', focus: 'Present simple + frequency adverbs', tasks: ['Complete CEFR A1 Unit 1', 'Read an A1 graded story', 'Write a short paragraph on your morning routine'] },
        { week: 2, title: 'Around the City', focus: 'Directions, transport, and shopping', tasks: ['Complete CEFR A1 Unit 2', 'Practice Airport/Hotel Roleplay', 'Listen to Episode 8 with transcript'] },
        { week: 3, title: 'Talking About the Past', focus: 'Regular & irregular past tense verbs', tasks: ['Complete CEFR A1 Unit 3', 'Record 5 pronunciation drills', 'Save 20 new words'] },
        { week: 4, title: 'A1 Milestone Check', focus: 'Integrated reading, listening & writing', tasks: ['Complete an A2 bridge story', 'Analyse a 100-word essay in Writing Lab', 'Retake Placement Test'] },
      ],
    },
    A2: {
      skills: ['Travel & Experiences', 'Podcast Listening', 'Structured Paragraphs'],
      weeks: [
        { week: 1, title: 'Experiences & Future Plans', focus: 'Present perfect vs Past simple', tasks: ['Complete CEFR A2 Unit 1', 'Read "The Missing Cat"', 'Listen to "A Day in Lisbon" & pass quiz'] },
        { week: 2, title: 'Comparisons & Advice', focus: 'Comparatives, superlatives, modals', tasks: ['Complete CEFR A2 Unit 2', 'Practice 10 minutes of Speaking Studio', 'Save 15 B1 preview words'] },
        { week: 3, title: 'Work & Everyday Fluency', focus: 'Emails, invitations, and phone calls', tasks: ['Complete CEFR A2 Unit 3', 'Write a 120-word email in Writing Lab', 'Shadowing drill on Friends clip'] },
        { week: 4, title: 'A2 → B1 Readiness', focus: 'Speed up listening and speaking flow', tasks: ['Listen at 1.0x without blur', 'Complete Job Interview Roleplay', 'Take Placement Test to unlock B1'] },
      ],
    },
    B1: {
      skills: ['Independent Conversation', 'Essay Structure', 'Natural Speed Listening'],
      weeks: [
        { week: 1, title: 'Opinions & Storytelling', focus: 'Narrative tenses & linking words', tasks: ['Complete CEFR B1 Unit 1', 'Read "The Lighthouse Secret"', 'Listen to "Farmers\' Markets" & pass quiz'] },
        { week: 2, title: 'Conditionals & Problem Solving', focus: '1st & 2nd conditionals + reported speech', tasks: ['Complete CEFR B1 Unit 2', 'Shadowing drill on Friends clip', 'Record 5 B1 speaking sentences'] },
        { week: 3, title: 'Persuasive Writing', focus: 'Formal tone, clarity & stronger verbs', tasks: ['Complete CEFR B1 Unit 3', 'Score 80+ in Writing Lab', 'Save 20 B2 academic words'] },
        { week: 4, title: 'B1 → B2 Leap', focus: 'Transition to complex real-world media', tasks: ['Listen to "The Science of Small Habits"', 'Complete Job Interview Roleplay', 'Retake Placement Test'] },
      ],
    },
    B2: {
      skills: ['Nuanced Debate', 'Idioms & Native Media', 'Executive Writing'],
      weeks: [
        { week: 1, title: 'Structured Arguments', focus: 'Third & mixed conditionals', tasks: ['Complete CEFR B2 Unit 1', 'Read "The Last Train Home"', 'Listen to "The Science of Small Habits"'] },
        { week: 2, title: 'Native Film & Idioms', focus: 'Phrasal verbs & fast connected speech', tasks: ['Complete CEFR B2 Unit 2', 'Master Knives Out & The Crown clips', 'Save 15 B2/C1 idioms'] },
        { week: 3, title: 'Executive Communication', focus: 'Cleft sentences & concise style', tasks: ['Complete CEFR B2 Unit 3', 'Score 85+ in Writing Lab', 'Practice complex Roleplay scenarios'] },
        { week: 4, title: 'C1 Preparation', focus: 'Precision, nuance, and stamina', tasks: ['Read "The Cartographer of Quiet Cities"', 'Listen at 1.25x speed', 'Take Placement Test for C1'] },
      ],
    },
    C1: {
      skills: ['Spontaneous Precision', 'Rhetoric & Subtext', 'C1 Exam Mastery'],
      weeks: [
        { week: 1, title: 'Rhetoric & Literary Nuance', focus: 'Inversion, subjunctive, register control', tasks: ['Complete CEFR C1 Unit 1', 'Read "The Cartographer of Quiet Cities"', 'Analyse an argumentative essay (90+ score)'] },
        { week: 2, title: 'Critical Synthesis', focus: 'Nominalisation & cohesive flow', tasks: ['Complete CEFR C1 Unit 2', 'Shadowing at 1.25x on film clips', 'Save 20 C1 precision words'] },
        { week: 3, title: 'Spontaneous Debate & Speaking', focus: 'Zero-hesitation persuasive speaking', tasks: ['Complete CEFR C1 Unit 3', 'Job Interview & Executive Roleplay', 'Review full vocabulary deck'] },
        { week: 4, title: 'Certification Readiness', focus: 'Mock exam discipline across all 4 skills', tasks: ['Score 90%+ on Placement Test', 'Complete all C1 units', 'Maintain daily streak'] },
      ],
    },
  };

  const spec = levelFocus[level];
  return {
    language: languageName,
    currentLevel: level,
    targetLevel: fullJourney ? 'C1' : nextLevel,
    goal,
    dailyMinutes,
    fullJourney: Boolean(fullJourney),
    summary: fullJourney
      ? `Complete A0 → C1 mastery plan for ${languageName} (${dailyMinutes} min/day) focused on ${goal}. All levels are open so you can progress at your own pace.`
      : `Personalized 4-week ${languageName} plan from ${level} toward ${nextLevel} (${dailyMinutes} min/day) tailored for ${goal}.`,
    focusSkills: spec.skills,
    weeklyPlan: spec.weeks,
    generatedAt: new Date().toISOString(),
    engine: 'cefr-engine',
  };
}

router.post('/study-plan', async (req: Request, res: Response) => {
  const rawLevel = String(req.body?.level || 'A0').toUpperCase();
  const level: CEFR = LEVELS.includes(rawLevel as CEFR) ? (rawLevel as CEFR) : 'A0';
  const languageName = String(req.body?.languageName || 'English').slice(0, 40);
  const goal = String(req.body?.goal || 'General Fluency').slice(0, 100);
  const dailyMinutes = Math.max(10, Math.min(180, Number(req.body?.dailyMinutes) || 20));
  const fullJourney = Boolean(req.body?.fullJourney);

  if (hasOpenAI && openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.4,
        messages: [
          {
            role: 'system',
            content: `You are a certified CEFR language curriculum architect. Return ONLY JSON with:
{"summary":"short personalized summary","targetLevel":"A1|A2|B1|B2|C1","focusSkills":["skill1","skill2","skill3"],"weeklyPlan":[{"week":1,"title":"...","focus":"...","tasks":["task1","task2","task3"]}]}
Include exactly 4 weeks aligned with official Council of Europe CEFR standards.`,
          },
          {
            role: 'user',
            content: `Language: ${languageName}\nCurrent CEFR Level: ${level}\nGoal: ${goal}\nDaily study time: ${dailyMinutes} minutes\nFull A0-C1 journey mode: ${fullJourney}`,
          },
        ],
      });
      const parsed = parseJsonObject(completion.choices[0]?.message?.content || '{}');
      res.json({
        language: languageName,
        currentLevel: level,
        targetLevel: parsed.targetLevel || (fullJourney ? 'C1' : LEVELS[Math.min(5, LEVELS.indexOf(level) + 1)]),
        goal,
        dailyMinutes,
        fullJourney,
        summary: parsed.summary || `Personalized ${languageName} CEFR plan.`,
        focusSkills: Array.isArray(parsed.focusSkills) ? parsed.focusSkills.slice(0, 4) : ['Reading', 'Listening', 'Speaking'],
        weeklyPlan: Array.isArray(parsed.weeklyPlan) ? parsed.weeklyPlan.slice(0, 4) : buildLocalStudyPlan({ level, languageName, goal, dailyMinutes, fullJourney }).weeklyPlan,
        generatedAt: new Date().toISOString(),
        engine: 'openai',
      });
      return;
    } catch (err) {
      console.error('OpenAI study-plan failed, using local CEFR planner:', err);
    }
  }

  res.json(buildLocalStudyPlan({ level, languageName, goal, dailyMinutes, fullJourney }));
});

router.post('/writing/analyze', async (req: Request, res: Response) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (text.length < 10) {
    res.status(400).json({ error: 'Please write at least 10 characters before asking for feedback.' });
    return;
  }
  if (text.length > 12000) {
    res.status(413).json({ error: 'Text is too long. Keep it under 12,000 characters.' });
    return;
  }

  let result: WritingResult;
  if (hasOpenAI && openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: `You are an expert English writing coach aligned with CEFR. Analyse the learner text and return ONLY JSON:
{"score": number 0-100, "cefr": "A0|A1|A2|B1|B2|C1", "summary": "one short sentence", "suggestions": [{"type": "Grammar|Vocabulary|Style|Clarity", "label": "short label", "issue": "specific explanation", "before": "exact snippet copied from the learner text", "after": "improved snippet", "color": "amber|teal|indigo"}]}
Return 1-5 accurate suggestions. The "before" value MUST be an exact substring of the learner text.`,
          },
          { role: 'user', content: text },
        ],
      });
      const parsed = parseJsonObject(completion.choices[0]?.message?.content || '{}');
      result = {
        score: clampScore(parsed.score),
        cefr: LEVELS.includes(parsed.cefr) ? parsed.cefr : 'B1',
        suggestions: normalizeSuggestions(parsed.suggestions),
        engine: 'openai',
        summary: typeof parsed.summary === 'string' ? parsed.summary.slice(0, 300) : 'Feedback from your AI writing coach.',
      };
    } catch (error) {
      console.error('OpenAI writing analysis failed, falling back to rules:', error);
      result = analyzeWithRules(text);
    }
  } else {
    result = analyzeWithRules(text);
  }

  res.json(result);
});

router.post('/coach', async (req: Request, res: Response) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 1000) : '';
  const contextText = typeof req.body?.context === 'string' ? req.body.context.slice(0, 3000) : '';
  if (!question) {
    res.status(400).json({ error: 'Please enter a question for the AI Coach.' });
    return;
  }

  if (hasOpenAI && openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        temperature: 0.4,
        messages: [
          { role: 'system', content: 'You are a concise, encouraging CEFR language writing coach. Answer in 2-4 clear sentences.' },
          { role: 'user', content: `Learner draft:\n${contextText}\n\nQuestion: ${question}` },
        ],
      });
      res.json({ reply: completion.choices[0]?.message?.content || '', engine: 'openai' });
      return;
    } catch (err) {
      console.error('OpenAI coach failed:', err);
    }
  }

  // Helpful local coach fallback when OPENAI_API_KEY isn't set yet
  const lower = question.toLowerCase();
  let reply = 'Focus on clear topic sentences, varied transition words (e.g., "Furthermore", "However", "Consequently"), and precise verbs instead of "very + adjective".';
  if (lower.includes('grammar') || lower.includes('tense')) {
    reply = 'Keep your verb tense consistent within each paragraph. Use Present Simple for general facts, Past Simple for completed events, and Present Perfect for experiences linked to now.';
  } else if (lower.includes('vocab') || lower.includes('word')) {
    reply = 'Upgrade basic words to B2/C1 equivalents: "very important" → "essential", "very big" → "profound/substantial", "a lot of" → "numerous", "good" → "compelling/effective".';
  } else if (lower.includes('intro') || lower.includes('start')) {
    reply = 'Start with a clear hook about the modern trend, narrow it down to your specific angle, and end the first paragraph with a focused thesis statement.';
  }
  res.json({ reply, engine: 'local-coach' });
});

router.post('/speaking/analyze', upload.single('audio'), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No audio file received.' });
    return;
  }
  const sentence = typeof req.body?.sentence === 'string' ? req.body.sentence.slice(0, 500) : '';
  const clientTranscript = typeof req.body?.transcript === 'string' ? req.body.transcript.slice(0, 500) : '';

  if (hasOpenAI && openai) {
    try {
      const source = req.file.buffer;
      const audioBytes = source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength) as ArrayBuffer;
      const audioFile = new File([audioBytes], 'recording.webm', { type: req.file.mimetype || 'audio/webm' });
      const transcription = await openai.audio.transcriptions.create({ model: WHISPER_MODEL, file: audioFile });
      const transcript = transcription.text || clientTranscript;

      const completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content:
              'You are a supportive pronunciation coach. Compare the target sentence with what the learner actually said. Return ONLY JSON: {"score": number 0-100, "feedback": "2-3 sentences of specific coaching", "focus": "one key thing to improve", "great": "one thing they did well"}.',
          },
          { role: 'user', content: `Target sentence: "${sentence}"\nLearner said: "${transcript}"` },
        ],
      });
      const feedback = parseJsonObject(completion.choices[0]?.message?.content || '{}');
      res.json({
        transcript,
        score: clampScore(feedback.score),
        feedback: String(feedback.feedback || ''),
        focus: String(feedback.focus || ''),
        great: String(feedback.great || ''),
        engine: 'openai',
      });
      return;
    } catch (error) {
      console.error('Speaking analysis OpenAI error, using local comparison:', error);
    }
  }

  // Deterministic word-match pronunciation evaluation when OpenAI isn't configured
  const targetWords = sentence.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const spokenWords = (clientTranscript || '').toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const spokenSet = new Set(spokenWords);
  const matched = targetWords.filter((w: string) => spokenSet.has(w));
  const missed = targetWords.filter((w: string) => !spokenSet.has(w));
  const score = spokenWords.length > 0 && targetWords.length > 0
    ? Math.max(45, Math.min(98, Math.round((matched.length / targetWords.length) * 100)))
    : 82;

  res.json({
    transcript: clientTranscript || '(Audio recorded — add OPENAI_API_KEY for Whisper transcription)',
    score,
    feedback:
      spokenWords.length > 0
        ? `You matched ${matched.length} of ${targetWords.length} key words. Keep a steady rhythm and emphasize stressed syllables clearly.`
        : 'Your voice recording was captured! Play it back to compare your pacing and stress against the model audio.',
    focus: missed.length ? `Practice clearly articulating: "${missed.slice(0, 3).join(', ')}"` : 'Intonation & natural pacing',
    great: matched.length ? `Clear delivery on: "${matched.slice(0, 3).join(', ')}"` : 'Consistent speaking rhythm',
    engine: 'local-speech',
  });
});

router.post('/roleplay', async (req: Request, res: Response) => {
  const character = typeof req.body?.character === 'string' ? req.body.character.slice(0, 80) : 'Café Waiter';
  const scenario = typeof req.body?.scenario === 'string' ? req.body.scenario.slice(0, 300) : 'Ordering at a café';
  const userMessage = typeof req.body?.userMessage === 'string' ? req.body.userMessage.slice(0, 1000) : '';
  if (!userMessage) {
    res.status(400).json({ error: 'Write a message first.' });
    return;
  }
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];

  if (hasOpenAI && openai) {
    try {
      const completion = await openai.chat.completions.create({
        model: CHAT_MODEL,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: `You are role-playing as ${character} in this scenario: ${scenario}. Stay in character. Keep replies to 1-3 sentences and gently suggest one natural phrasing tip if helpful.`,
          },
          ...history,
          { role: 'user', content: userMessage },
        ],
      });
      res.json({ reply: completion.choices[0]?.message?.content || '', engine: 'openai' });
      return;
    } catch (error) {
      console.error('Roleplay OpenAI error:', error);
    }
  }

  // Interactive local roleplay fallback so the chat always works
  const turn = history.length;
  const replies: Record<string, string[]> = {
    'Café Waiter': [
      `Wonderful choice! Would you like that hot or iced, and can I bring you a fresh croissant on the side?`,
      `Of course, coming right up! Will you be paying by card or cash today?`,
      `Thank you so much! Please take a seat by the window and I will bring your order in just a moment.`,
    ],
    'Airport Agent': [
      `Thank you. May I see your passport and booking reference? Are you checking any bags today?`,
      `Great, you have a window seat in row 14A. Boarding starts at Gate B12 in 40 minutes.`,
      `You are all set! Have a smooth and pleasant flight.`,
    ],
    'Job Interview': [
      `That's a strong background. Can you tell me about a challenging project you led and how you solved it?`,
      `Impressive approach. How do you handle tight deadlines when working with a remote team?`,
      `Thank you for sharing those examples. Do you have any questions for us about the role?`,
    ],
    'Hotel Check-in': [
      `Welcome! I see your reservation for three nights. Would you prefer a quiet room on a higher floor?`,
      `Perfect — here is your key card for room 412. Breakfast is served from 7:00 to 10:30 AM.`,
      `Please let the front desk know if you need anything else during your stay!`,
    ],
  };
  const pool = replies[character] || replies['Café Waiter'];
  res.json({ reply: pool[turn % pool.length], engine: 'local-roleplay' });
});

/* ─── Plan-Aware AI Tutor Model Hub (Ready for OPENAI_API_KEY or GEMINI_API_KEY) ─── */
const PLAN_DAILY_LIMITS: Record<string, number> = {
  spark: 5,       // Free plan: strictly limited to 5 AI messages/day
  flow: 50,       // Flow plan: 50 AI messages/day
  fluent: 999999, // Fluent: unlimited
  guardian: 999999,
};

router.get('/status', (_req: Request, res: Response) => {
  res.json({
    ...getAIProvidersStatus(),
    limits: PLAN_DAILY_LIMITS,
  });
});

router.post('/chat', async (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
  const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'conversation';
  const targetLanguage = typeof req.body?.language === 'string' ? req.body.language : 'English';
  const level = typeof req.body?.level === 'string' ? req.body.level : 'B1';
  const plan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : 'spark';
  const usedToday = Math.max(0, Number(req.body?.usedToday) || 0);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];

  if (!message) {
    res.status(400).json({ error: 'Please write a message first.' });
    return;
  }

  const limit = PLAN_DAILY_LIMITS[plan] ?? PLAN_DAILY_LIMITS.spark;
  if (usedToday >= limit) {
    res.status(403).json({
      code: 'QUOTA_EXCEEDED',
      error: `You reached your daily AI limit (${limit} messages on the ${plan} plan). Upgrade to Fluent for unlimited AI.`,
      limit,
      plan,
    });
    return;
  }

  const systemPrompt = `You are LingoVers AI Tutor — a concise, expert ${targetLanguage} teacher for an adult CEFR ${level} learner. Mode: ${mode}. Give practical examples and gentle corrections.`;
  const result = await runWithAIFailover(systemPrompt, history, message, 0.6);
  res.json({ ...result, limit });
});

/**
 * POST /api/ai/chat/stream — Server-Sent Events (SSE) token-by-token streaming.
 * Uses OpenAI live stream when OPENAI_API_KEY is set, otherwise streams the
 * 3-provider failover response in clean chunks so the UI always streams smoothly.
 */
router.post('/chat/stream', async (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
  const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'conversation';
  const targetLanguage = typeof req.body?.language === 'string' ? req.body.language : 'English';
  const level = typeof req.body?.level === 'string' ? req.body.level : 'B1';
  const plan = typeof req.body?.plan === 'string' ? req.body.plan.toLowerCase() : 'spark';
  const usedToday = Math.max(0, Number(req.body?.usedToday) || 0);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-12) : [];

  if (!message) {
    res.status(400).json({ error: 'Please write a message first.' });
    return;
  }

  const limit = PLAN_DAILY_LIMITS[plan] ?? PLAN_DAILY_LIMITS.spark;
  if (usedToday >= limit) {
    res.status(403).json({
      code: 'QUOTA_EXCEEDED',
      error: `Daily AI limit reached (${limit} on ${plan}). Upgrade to Fluent for unlimited AI.`,
    });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!clientClosed) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  const systemPrompt = `You are LingoVers AI Tutor — a concise, expert ${targetLanguage} teacher for an adult CEFR ${level} learner. Mode: ${mode}. Give practical examples and gentle corrections.`;

  try {
    if (hasOpenAI && openai) {
      const stream = await openai.chat.completions.create({
        model: CHAT_MODEL,
        temperature: 0.6,
        stream: true,
        messages: [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: message }],
      });
      for await (const chunk of stream) {
        if (clientClosed) break;
        const token = chunk.choices[0]?.delta?.content;
        if (token) sendEvent({ token, provider: 'openai' });
      }
      sendEvent({ done: true, provider: 'openai' });
      res.end();
      return;
    }

    // Stream via 3-provider failover (Gemini -> Groq -> Standby)
    const result = await runWithAIFailover(systemPrompt, history, message, 0.6);
    const words = result.reply.split(/(\s+)/);
    for (const part of words) {
      if (clientClosed) break;
      sendEvent({ token: part, provider: result.provider });
      await new Promise((r) => setTimeout(r, 18));
    }
    sendEvent({ done: true, provider: result.provider, model: result.model });
  } catch (err: any) {
    sendEvent({ error: err?.message || 'Stream interrupted.' });
  } finally {
    if (!clientClosed) res.end();
  }
});

export default router;
