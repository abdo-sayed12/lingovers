import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Languages,
  ListChecks,
  Loader2,
  PenTool,
  RefreshCw,
  Send,
  Sparkles,
  Volume2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  generateAIExam,
  getLatestAIExam,
  gradeAIExam,
  prepareAIExamAudio,
  saveAIExamAnswers,
  type AIExam,
  type AIExamGradeResult,
  type AIExamQuestion,
} from '@/lib/api';
import { recordActivity } from '@/lib/learning';
import { stopSpeech } from '@/lib/tts';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';

const EXAM_LEVEL_OPTIONS = [
  { id: 'A0', labelAr: 'A0 (مبتدئ تماماً)', labelEn: 'A0 (Starter)', officialQ: 20, officialMin: 25 },
  { id: 'A1', labelAr: 'A1 (أساسي)', labelEn: 'A1 (Elementary)', officialQ: 25, officialMin: 30 },
  { id: 'A2', labelAr: 'A2 (ما قبل المتوسط)', labelEn: 'A2 (Pre-Int)', officialQ: 30, officialMin: 40 },
  { id: 'B1', labelAr: 'B1 (متوسط)', labelEn: 'B1 (Intermediate)', officialQ: 35, officialMin: 50 },
  { id: 'B2', labelAr: 'B2 (فوق المتوسط)', labelEn: 'B2 (Upper-Int)', officialQ: 40, officialMin: 60 },
  { id: 'C1', labelAr: 'C1 (متقدم)', labelEn: 'C1 (Advanced)', officialQ: 45, officialMin: 70 },
  { id: 'C2', labelAr: 'C2 (إتقان كامل)', labelEn: 'C2 (Mastery)', officialQ: 45, officialMin: 75 },
  { id: 'ALL', labelAr: 'كل المستويات (شامل A0–C2)', labelEn: 'All Levels (Comprehensive A0–C2)', officialQ: 45, officialMin: 75 },
] as const;

const CUSTOM_COUNTS = [15, 20, 25, 30, 35, 40, 45] as const;
const DIFFICULTY_OPTIONS = [
  { id: 'standard' as const, labelAr: 'متوسط (متوازن)', labelEn: 'Standard' },
  { id: 'hard' as const, labelAr: 'صعب (تحدّي حقيقي)', labelEn: 'Hard' },
  { id: 'strict' as const, labelAr: 'احترافي صارم (IELTS / CEFR)', labelEn: 'Strict Exam Grade' },
];

/**
 * Every section the exam API can return, with the name the learner sees.
 *
 * The record is keyed by the API's own section union, so adding a section on
 * the server without labelling it here fails the TypeScript build. Anything
 * unrecognised that still reaches the page falls back to a readable version of
 * its own id, so no question can appear with a bare prompt and no section name.
 */
const SECTION_META: Record<
  AIExamQuestion['section'],
  { labelEn: string; labelAr: string; Icon: LucideIcon; className: string }
> = {
  reading: { labelEn: 'Reading Comprehension', labelAr: 'فهم القراءة (قصة)', Icon: BookOpen, className: 'text-sky-400' },
  listening: { labelEn: 'Listening', labelAr: 'الاستماع', Icon: Headphones, className: 'text-emerald-400' },
  vocabulary: { labelEn: 'Vocabulary', labelAr: 'المفردات', Icon: Languages, className: 'text-fuchsia-400' },
  grammar: { labelEn: 'Grammar', labelAr: 'القواعد', Icon: FileText, className: 'text-violet-400' },
  true_false: { labelEn: 'True / False', labelAr: 'صح / خطأ', Icon: ListChecks, className: 'text-amber-300' },
  writing: { labelEn: 'Writing', labelAr: 'الكتابة', Icon: PenTool, className: 'text-amber-400' },
};

function sectionMeta(section: string) {
  const known = SECTION_META[section as AIExamQuestion['section']];
  if (known) return known;
  const readable = String(section || 'question')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  return { labelEn: readable, labelAr: readable, Icon: FileText, className: 'text-slate-300' };
}

interface ExamPrepWorkspaceProps {
  languageCode: string;
  languageName: string;
  defaultLevel: string;
  isRTL: boolean;
  disabled?: boolean;
  onQuotaChange?: () => void;
}

export function ExamPrepWorkspace({
  languageCode,
  languageName,
  defaultLevel,
  isRTL,
  disabled,
  onQuotaChange,
}: ExamPrepWorkspaceProps) {
  const [examMode, setExamMode] = useState<'official' | 'custom'>('official');
  const [selectedLevel, setSelectedLevel] = useState<string>(defaultLevel || 'B1');
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [difficulty, setDifficulty] = useState<'standard' | 'hard' | 'strict'>('hard');
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [backfillingAudio, setBackfillingAudio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storedAudioRef = useRef<HTMLAudioElement | null>(null);
  const backfillAttemptsRef = useRef(0);

  const [exam, setExam] = useState<AIExam | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [gradeResult, setGradeResult] = useState<AIExamGradeResult | null>(null);

  const storageKey = `lingoverse_active_exam_${languageCode}`;

  const stopStoredAudio = () => {
    if (storedAudioRef.current) {
      storedAudioRef.current.pause();
      storedAudioRef.current = null;
    }
  };

  // Play ONLY a pre-generated stored clip (GET supabase.co/storage/...).
  // Never calls click-time POST /api/tts synthesis.
  const playStoredClip = (url?: string) => {
    if (!url) return;
    stopStoredAudio();
    const audio = new Audio(url);
    storedAudioRef.current = audio;
    void audio.play().catch(() => {
      storedAudioRef.current = null;
    });
  };

  const selectedLevelSpec =
    EXAM_LEVEL_OPTIONS.find((o) => o.id === selectedLevel) || EXAM_LEVEL_OPTIONS[3];

  const handleSelectLevel = (lvl: string) => {
    setSelectedLevel(lvl);
  };

  // Live countdown timer during active exam
  useEffect(() => {
    if (!exam || gradeResult) return;
    if (secondsLeft <= 0) {
      void handleSubmitExam();
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, gradeResult, secondsLeft]);

  useEffect(() => {
    return () => {
      stopSpeech();
      stopStoredAudio();
    };
  }, []);

  // Restore an in-progress exam on mount / page reload so stored audio clips
  // and learner answers are never discarded.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { exam: serverExam } = await getLatestAIExam(languageCode);
        if (!mounted) return;
        if (serverExam && serverExam.questions?.length) {
          setExam(serverExam);
          setAnswers(serverExam.answers || {});
          const elapsedSec = Math.max(0, Math.floor((Date.now() - new Date(serverExam.generatedAt).getTime()) / 1000));
          const remaining = Math.max(60, serverExam.durationMinutes * 60 - elapsedSec);
          setSecondsLeft(remaining);
          return;
        }
      } catch {
        // Fallback to sessionStorage below
      }
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as { exam: AIExam; answers: Record<string, number | string>; secondsLeft: number };
        if (parsed?.exam?.questions?.length) {
          setExam(parsed.exam);
          setAnswers(parsed.answers || {});
          setSecondsLeft(Math.max(60, parsed.secondsLeft || parsed.exam.durationMinutes * 60));
        }
      } catch {
        // Ignore corrupt sessionStorage
      }
    })();
    return () => {
      mounted = false;
    };
  }, [languageCode, storageKey]);

  // Keep sessionStorage synced with active exam + audio map + answers
  useEffect(() => {
    if (!exam || gradeResult) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ exam, answers, secondsLeft }));
    } catch {
      // Ignore storage quota errors
    }
  }, [exam, answers, secondsLeft, gradeResult, storageKey]);

  // Debounced server-side answer persistence
  useEffect(() => {
    if (!exam || gradeResult || Object.keys(answers).length === 0) return;
    const t = setTimeout(() => {
      void saveAIExamAnswers(exam.examId, answers).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [exam, answers, gradeResult]);

  // Warm every stored listening + vocabulary clip as soon as URLs arrive
  useEffect(() => {
    if (!exam) return;
    const clips = exam.questions
      .filter((item) => (item.section === 'listening' || item.section === 'vocabulary') && item.audioUrl)
      .slice(0, 20)
      .map((item) => {
        const audio = new Audio();
        audio.preload = 'auto';
        audio.src = String(item.audioUrl);
        return audio;
      });
    return () => {
      for (const audio of clips) audio.src = '';
    };
  }, [exam]);

  // Background backfill: if any listening or vocabulary item is still 'preparing'
  // (missed the initial budget), keep preparing in the background and retry up
  // to 3 times automatically before marking genuinely failed clips as 'failed'.
  const runAudioBackfill = async (targetExam: AIExam, finalAttempt = false) => {
    if (backfillingAudio) return;
    setBackfillingAudio(true);
    try {
      const resp = await prepareAIExamAudio(targetExam.examId, {
        questions: targetExam.questions,
        languageCode: targetExam.languageCode,
        finalAttempt,
      });
      setExam((prev) => {
        if (!prev || prev.examId !== targetExam.examId) return prev;
        return {
          ...prev,
          questions: prev.questions.map((item) => {
            const patch = resp.audioMap[item.id];
            if (!patch) return item;
            return {
              ...item,
              audioUrl: patch.audioUrl ?? item.audioUrl,
              audioStatus: patch.audioStatus ?? item.audioStatus,
              audioError: patch.audioError,
            };
          }),
        };
      });
    } catch {
      if (finalAttempt) {
        setExam((prev) => {
          if (!prev || prev.examId !== targetExam.examId) return prev;
          return {
            ...prev,
            questions: prev.questions.map((item) =>
              !item.audioUrl && (item.section === 'listening' || item.section === 'vocabulary')
                ? { ...item, audioStatus: 'failed', audioError: 'Audio backfill request failed' }
                : item,
            ),
          };
        });
      }
    } finally {
      setBackfillingAudio(false);
    }
  };

  useEffect(() => {
    if (!exam || gradeResult || backfillingAudio) return;
    const hasPending = exam.questions.some(
      (item) =>
        (item.section === 'listening' || item.section === 'vocabulary') &&
        !item.audioUrl &&
        item.audioStatus !== 'failed',
    );
    if (!hasPending) return;
    if (backfillAttemptsRef.current >= 3) return;
    backfillAttemptsRef.current += 1;
    const isFinal = backfillAttemptsRef.current >= 3;
    const timer = setTimeout(() => {
      void runAudioBackfill(exam, isFinal);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam, gradeResult, backfillingAudio]);

  const handleGenerateExam = async () => {
    if (disabled || generating) return;
    setGenerating(true);
    setError(null);
    setGradeResult(null);
    setExam(null);
    setAnswers({});
    setCurrentIdx(0);
    stopSpeech();

    try {
      const generated = await generateAIExam({
        level: selectedLevel,
        examMode,
        difficulty: examMode === 'official' ? 'hard' : difficulty,
        languageCode,
        languageName,
        questionCount: examMode === 'official' ? selectedLevelSpec.officialQ : questionCount,
        uiLang: isRTL ? 'ar' : 'en',
      });
      backfillAttemptsRef.current = 0;
      setExam(generated);
      setSecondsLeft(generated.durationMinutes * 60);
      onQuotaChange?.();
    } catch (err: any) {
      setError(err?.message || (isRTL ? 'تعذر توليد الامتحان الآن.' : 'Could not generate exam right now.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!exam || grading || gradeResult) return;
    setGrading(true);
    setError(null);
    stopSpeech();

    try {
      const graded = await gradeAIExam({
        examId: exam.examId,
        questions: exam.questions,
        answers,
        languageName: exam.languageName,
        uiLang: isRTL ? 'ar' : 'en',
      });
      setGradeResult(graded);
      try { sessionStorage.removeItem(storageKey); } catch { /* ignore */ }
      const earnedXp = Math.max(20, Math.round(graded.totalScore * 0.6));
      await recordActivity('ai_exam_completed', earnedXp, `AI Exam (${exam.level}) — ${graded.totalScore}%`, exam.languageCode).catch(() => {});
    } catch (err: any) {
      setError(err?.message || (isRTL ? 'تعذر تصحيح الامتحان.' : 'Could not grade the exam.'));
    } finally {
      setGrading(false);
    }
  };

  // Post-exam review playback: stored clip ONLY (never click-time synthesis).
  const playReviewAudio = (item: AIExamQuestion) => {
    if (!item.audioUrl) return;
    playStoredClip(item.audioUrl);
  };

  const answeredCount = useMemo(() => {
    if (!exam) return 0;
    return exam.questions.filter((q) => {
      const val = answers[q.id];
      return typeof val === 'number' || (typeof val === 'string' && val.trim().length > 0);
    }).length;
  }, [exam, answers]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const sectionLabel = (sec: string) => {
    const meta = sectionMeta(sec);
    return isRTL ? meta.labelAr : meta.labelEn;
  };

  const sectionIcon = (sec: string, size = 14) => {
    const meta = sectionMeta(sec);
    const Icon = meta.Icon;
    return <Icon size={size} className={meta.className} />;
  };

  // ── STATE 1: EXAM GENERATOR CONFIGURATOR ──────────────────────────
  if (!exam) {
    return (
      <Card className="space-y-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-0.5 text-xs font-bold text-violet-200">
              <GraduationCap size={13} /> {isRTL ? 'مولّد الامتحانات بالذكاء الاصطناعي' : 'AI Exam Generator'}
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-white">
              {isRTL
                ? `جهّز امتحان ${languageName} حقيقي ومؤقّت`
                : `Generate a Real Timed ${languageName} Exam`}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {isRTL
                ? 'الذكاء الاصطناعي يولّد لك امتحاناً كاملاً يشمل (قراءة قصة + استماع صوتي + قواعد ومفردات + كتابة). لا تظهر الإجابات أثناء الامتحان — يتم التصحيح الدقيق وإظهار النتيجة والشرح بعد تسليم الامتحان بالكامل.'
                : 'AI generates a fresh multi-skill exam (Reading passage + Listening audio + Grammar & Vocab + Writing). Answers stay hidden until you submit, then every question is graded accurately with full explanations.'}
            </p>
          </div>
        </div>

        {/* Mode Switcher: Official CEFR Exam vs Custom Exam */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setExamMode('official')}
            className={`rounded-2xl border p-4 text-start transition ${
              examMode === 'official'
                ? 'border-violet-400 bg-violet-600/25 text-white shadow-lg shadow-violet-600/15'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
            }`}
          >
            <div className="text-sm font-extrabold">
              {isRTL ? 'امتحان رسمي (الإطار الأوروبي CEFR)' : 'Official CEFR Exam'}
            </div>
            <div className="mt-1 text-xs text-slate-300">
              {isRTL
                ? 'عدد الأسئلة والوقت يتحددان تلقائياً حسب معايير المستوى الأوروبي + المنهج الفعلي والذكاء الاصطناعي.'
                : 'Official CEFR question count & timer set automatically per level from curriculum + AI.'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setExamMode('custom')}
            className={`rounded-2xl border p-4 text-start transition ${
              examMode === 'custom'
                ? 'border-amber-400 bg-amber-500/20 text-white shadow-lg shadow-amber-500/15'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
            }`}
          >
            <div className="text-sm font-extrabold">
              {isRTL ? 'امتحان مخصص (15 إلى 45 سؤال)' : 'Custom Exam (15–45 Questions)'}
            </div>
            <div className="mt-1 text-xs text-slate-300">
              {isRTL
                ? 'اختر العدد الدقيق للأسئلة ومستوى الصعوبة (متوسط / صعب / احترافي صارم).'
                : 'Pick exact question count (15–45) and difficulty level.'}
            </div>
          </button>
        </div>

        {/* Level Selector */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-slate-300">
            {isRTL ? '1. اختر المستوى الذي تريد الامتحان فيه:' : '1. Choose exam level:'}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EXAM_LEVEL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectLevel(opt.id)}
                className={`rounded-xl border px-3 py-2.5 text-start text-xs font-bold transition ${
                  selectedLevel === opt.id
                    ? 'border-violet-400 bg-gradient-to-r from-violet-600/40 to-fuchsia-600/30 text-white shadow-md shadow-violet-600/20'
                    : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                } ${opt.id === 'ALL' ? 'col-span-2 sm:col-span-2' : ''}`}
              >
                <div>{isRTL ? opt.labelAr : opt.labelEn}</div>
                {examMode === 'official' && (
                  <div className="mt-0.5 text-[10px] font-normal text-violet-200/80">
                    {isRTL ? `${opt.officialQ} سؤال · ${opt.officialMin} دقيقة` : `${opt.officialQ} Q · ${opt.officialMin} min`}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Exam Controls (only shown in Custom mode) */}
        {examMode === 'custom' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">
                {isRTL ? '2. عدد الأسئلة الدقيق:' : '2. Exact question count:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      questionCount === cnt
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">
                {isRTL ? '3. درجة الصعوبة:' : '3. Difficulty:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DIFFICULTY_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      difficulty === d.id
                        ? 'border-violet-400 bg-violet-600/30 text-white'
                        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {isRTL ? d.labelAr : d.labelEn}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-violet-400/25 bg-violet-500/[0.07] px-4 py-3.5">
            <Clock size={22} className="flex-shrink-0 text-violet-300" />
            <div className="text-xs leading-relaxed">
              <div className="font-extrabold text-white">
                {isRTL
                  ? `مواصفات امتحان الإطار الأوروبي (${selectedLevel === 'ALL' ? 'شامل A0–C2' : `المستوى ${selectedLevel}`})`
                  : `Official CEFR Specification (${selectedLevel === 'ALL' ? 'Comprehensive A0–C2' : `Level ${selectedLevel}`})`}
              </div>
              <div className="text-slate-200">
                {isRTL
                  ? `${selectedLevelSpec.officialQ} سؤالاً معتمداً (قراءة من المنهج + استماع بصوت بشري + قواعد ومفردات + كتابة) · المدة الرسمية: ${selectedLevelSpec.officialMin} دقيقة.`
                  : `${selectedLevelSpec.officialQ} verified questions (Curriculum Reading + Neural Listening + Grammar & Vocab + Writing) · Official timer: ${selectedLevelSpec.officialMin} min.`}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <Button
          size="lg"
          className="w-full"
          disabled={disabled || generating}
          onClick={() => void handleGenerateExam()}
        >
          {generating ? (
            <>
              <Loader2 size={17} className="animate-spin" />
              {isRTL ? 'جاري توليد الامتحان بالذكاء الاصطناعي...' : 'Generating your AI exam...'}
            </>
          ) : (
            <>
              <Sparkles size={17} />
              {isRTL ? 'توليد الامتحان وبدء الاختبار الآن' : 'Generate Exam & Start Now'}
            </>
          )}
        </Button>
      </Card>
    );
  }

  // ── STATE 3: POST-EXAM GRADING & FULL REVIEW ──────────────────────
  if (gradeResult) {
    return (
      <div className="space-y-5">
        <Card className="border-violet-400/35 bg-gradient-to-br from-violet-950/60 via-[#120e24] to-[#120e24] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-amber-500 text-2xl font-black text-white shadow-lg">
                {gradeResult.totalScore}%
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Award size={16} className="text-amber-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {isRTL ? 'نتيجة الامتحان النهائية' : 'Final Exam Result'}
                  </span>
                </div>
                <h2 className="mt-0.5 text-xl font-extrabold text-white">{exam.title}</h2>
                <p className="mt-1 text-xs text-slate-300">
                  {isRTL
                    ? `أجبت إجابة صحيحة على ${gradeResult.correctCount} من ${gradeResult.totalQuestions} سؤال · المستوى التقديري: ${gradeResult.estimatedCefr}`
                    : `${gradeResult.correctCount} / ${gradeResult.totalQuestions} correct · Estimated CEFR: ${gradeResult.estimatedCefr}`}
                </p>
              </div>
            </div>

            <Button onClick={() => { setExam(null); setGradeResult(null); }}>
              <RefreshCw size={15} /> {isRTL ? 'توليد امتحان جديد' : 'Generate New Exam'}
            </Button>
          </div>

          {/* Section Breakdown */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(gradeResult.sections).map(([sec, stat]) => (
              <div key={sec} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  {sectionIcon(sec)} {sectionLabel(sec)}
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-white">{stat.scorePct}%</div>
                <div className="text-[11px] text-slate-400">
                  {stat.correct} / {stat.total}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Detailed Question-by-Question Answer Review */}
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-white">
            {isRTL ? 'التصحيح الكامل ومراجعة الإجابات:' : 'Full Answer Key & Explanations:'}
          </h3>
          {exam.questions.map((q, idx) => {
            const res = gradeResult.results.find((r) => r.id === q.id);
            const ok = res?.isCorrect ?? false;
            return (
              <Card
                key={q.id}
                className={`space-y-3 border p-4 ${
                  ok ? 'border-emerald-500/30 bg-emerald-500/[0.04]' : 'border-rose-500/30 bg-rose-500/[0.04]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {ok ? <CheckCircle2 size={16} className="text-emerald-400" /> : <XCircle size={16} className="text-rose-400" />}
                    <span className="text-white">
                      {isRTL ? `سؤال ${idx + 1}` : `Question ${idx + 1}`}
                    </span>
                    <CEFRBadge level={q.level as any} />
                    <span className="text-slate-400">{sectionLabel(q.section)}</span>
                  </div>
                  <span className={`text-xs font-extrabold ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {res?.scorePct ?? 0}%
                  </span>
                </div>

                {(res?.audioScript || q.audioScript) && (
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs text-slate-300">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-bold text-emerald-300">{isRTL ? 'نص الاستماع:' : 'Audio Transcript:'}</span>
                      {q.audioUrl ? (
                        <button
                          type="button"
                          onClick={() => playReviewAudio(q)}
                          className="inline-flex items-center gap-1 text-violet-300 hover:text-white"
                        >
                          <Volume2 size={12} /> {isRTL ? 'استمع' : 'Play'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-rose-300">
                          {isRTL ? 'الصوت غير متاح لهذا السؤال' : 'Audio unavailable'}
                        </span>
                      )}
                    </div>
                    <p dir="auto">{res?.audioScript || q.audioScript}</p>
                  </div>
                )}

                <p dir="auto" className="text-sm font-bold text-white">{q.prompt}</p>

                {q.section !== 'writing' && q.options ? (
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const correctIdx = res?.correctIndex ?? q.correctIndex;
                      const isCorrectOpt = oi === correctIdx;
                      const isUserOpt = oi === res?.userAnswer;
                      return (
                        <div
                          key={oi}
                          dir="auto"
                          className={`rounded-xl border px-3 py-2 text-xs ${
                            isCorrectOpt
                              ? 'border-emerald-400/60 bg-emerald-500/20 font-bold text-emerald-100'
                              : isUserOpt
                                ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                                : 'border-white/10 bg-white/[0.02] text-slate-400'
                          }`}
                        >
                          {opt}
                          {isCorrectOpt && <span className="ms-2 text-[10px] text-emerald-300">✓ {isRTL ? 'الإجابة الصحيحة' : 'Correct'}</span>}
                          {isUserOpt && !isCorrectOpt && <span className="ms-2 text-[10px] text-rose-300">✗ {isRTL ? 'إجابتك' : 'Your answer'}</span>}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                      <div className="mb-1 font-bold text-slate-400">{isRTL ? 'إجابتك:' : 'Your writing:'}</div>
                      <p dir="auto" className="text-slate-100">{String(res?.userAnswer || (isRTL ? '— لم تُكتب إجابة —' : '— No answer —'))}</p>
                    </div>
                    {res?.feedback && (
                      <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3 text-violet-100">
                        <strong className="block text-violet-200">{isRTL ? 'تقييم المصحح الذكي:' : 'Examiner Feedback:'}</strong>
                        {res.feedback}
                      </div>
                    )}
                    {res?.sampleAnswer && (
                      <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-emerald-100">
                        <strong className="block text-emerald-200">{isRTL ? 'إجابة نموذجية:' : 'Model Answer:'}</strong>
                        <span dir="auto">{res.sampleAnswer}</span>
                      </div>
                    )}
                  </div>
                )}

                {(res?.explanation || q.explanation) && (
                  <p className="text-xs leading-relaxed text-slate-300">
                    <strong className="text-amber-300">{isRTL ? 'الشرح: ' : 'Explanation: '}</strong>
                    {res?.explanation || q.explanation}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // ── STATE 2: ACTIVE TIMED EXAM (NO SPOILERS UNTIL SUBMIT) ─────────
  const q = exam.questions[currentIdx];
  const isListeningPreparing =
    q.section === 'listening' && !q.audioUrl && q.audioStatus !== 'failed';
  const isListeningFailed = q.section === 'listening' && !q.audioUrl && q.audioStatus === 'failed';
  const isVocabPreparing =
    q.section === 'vocabulary' && !q.audioUrl && q.audioStatus === 'preparing';
  const isVocabFailed = q.section === 'vocabulary' && !q.audioUrl && q.audioStatus === 'failed';

  return (
    <div className="space-y-4">
      {/* Exam Top Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="flex items-center gap-2">
            <CEFRBadge level={q.level as any} />
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200">
              {sectionIcon(q.section)} {sectionLabel(q.section)}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {exam.title} · {isRTL ? `تمت الإجابة على ${answeredCount} من ${exam.questions.length}` : `${answeredCount} / ${exam.questions.length} answered`}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            dir="ltr"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-extrabold ${
              secondsLeft < 120
                ? 'border-rose-400/60 bg-rose-500/20 text-rose-200 animate-pulse'
                : 'border-white/15 bg-white/[0.06] text-white'
            }`}
          >
            <Clock size={14} className="text-violet-300" />
            {formatTimer(secondsLeft)}
          </div>
          <Button size="sm" disabled={grading} onClick={() => void handleSubmitExam()}>
            {grading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {isRTL ? 'تسليم وتصحيح الامتحان' : 'Submit & Grade'}
          </Button>
        </div>
      </Card>

      {/* Question Navigator Palette */}
      <div className="flex flex-wrap gap-1.5">
        {exam.questions.map((item, idx) => {
          const isAns =
            typeof answers[item.id] === 'number' ||
            (typeof answers[item.id] === 'string' && String(answers[item.id]).trim().length > 0);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => { stopSpeech(); setCurrentIdx(idx); }}
              className={`h-8 w-8 rounded-lg border text-xs font-bold transition ${
                idx === currentIdx
                  ? 'border-violet-400 bg-violet-600 text-white'
                  : isAns
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/[0.04] text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Active Question Card (strict exam mode: NO instant correct/wrong reveal) */}
      <Card className="space-y-5 p-6">
        {q.section === 'reading' && q.passage && (
          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.06] p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <BookOpen size={13} /> {isRTL ? 'اقرأ النص التالي بعناية:' : 'Read the passage carefully:'}
            </div>
            <p dir="auto" className="font-serif text-sm leading-relaxed text-slate-100 whitespace-pre-wrap">
              {q.passage}
            </p>
          </div>
        )}

        {q.section === 'listening' && (q.audioUrl || q.audioScript) && (
          <div className="space-y-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Headphones size={14} /> {isRTL ? 'مقطع استماع بصوت بشري طبيعي — النص مخفي أثناء الامتحان' : 'Natural Neural Listening Clip — Transcript hidden during exam'}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {q.audioUrl
                    ? isRTL ? 'الملف الصوتي جاهز ومحفوظ — يمكنك إعادة الاستماع بحرية.' : 'Audio is pre-loaded and ready — replay freely.'
                    : isListeningPreparing
                      ? isRTL ? 'جاري تجهيز الملف الصوتي في الخلفية...' : 'Preparing audio clip in the background...'
                      : isRTL ? 'تعذر تجهيز مقطع الصوت لهذا السؤال.' : 'Audio clip could not be prepared for this question.'}
                </div>
              </div>
            </div>

            {q.audioUrl ? (
              <audio
                key={q.id}
                controls
                preload="auto"
                src={q.audioUrl}
                className="h-10 w-full rounded-xl"
              />
            ) : isListeningPreparing ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200">
                <Loader2 size={14} className="animate-spin flex-shrink-0" />
                <span>
                  {isRTL
                    ? 'جاري تجهيز المقطع الصوتي وحفظه — سيظهر المشغل تلقائياً خلال لحظات (يمكنك الانتقال لباقي الأسئلة والعودة).'
                    : 'Preparing & storing audio clip — the player will appear automatically in a moment (you can answer other questions meanwhile).'}
                </span>
              </div>
            ) : isListeningFailed ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="flex-shrink-0 text-rose-300" />
                  <span>
                    {isRTL
                      ? 'تعذر توليد الصوت لهذا السؤال حالياً.'
                      : 'Could not generate audio for this question.'}
                    {q.audioError ? ` (${q.audioError})` : ''}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={backfillingAudio}
                  onClick={() => void runAudioBackfill(exam, true)}
                >
                  {backfillingAudio ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                  {isRTL ? 'إعادة محاولة تجهيز الصوت' : 'Retry audio'}
                </Button>
              </div>
            ) : null}
          </div>
        )}

        {q.section === 'vocabulary' && (q.audioUrl || isVocabPreparing || isVocabFailed) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/[0.07] px-3.5 py-2.5 text-xs">
            {q.audioUrl ? (
              <>
                <span className="font-semibold text-fuchsia-200">
                  {isRTL ? 'نطق الكلمة محفوظ وجاهز' : 'Stored word pronunciation ready'}
                </span>
                <Button size="sm" variant="secondary" onClick={() => playStoredClip(q.audioUrl)}>
                  <Volume2 size={13} /> {isRTL ? 'استمع للنطق' : 'Play pronunciation'}
                </Button>
              </>
            ) : isVocabPreparing ? (
              <span className="inline-flex items-center gap-2 text-amber-200">
                <Loader2 size={13} className="animate-spin" />
                {isRTL ? 'جاري تجهيز نطق الكلمة...' : 'Preparing word pronunciation...'}
              </span>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 text-rose-200">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle size={13} /> {isRTL ? 'تعذر تجهيز نطق الكلمة' : 'Pronunciation unavailable'}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={backfillingAudio}
                  onClick={() => void runAudioBackfill(exam, true)}
                >
                  <RefreshCw size={12} /> {isRTL ? 'إعادة المحاولة' : 'Retry'}
                </Button>
              </div>
            )}
          </div>
        )}

        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-400">
            <span>
              {isRTL ? `السؤال ${currentIdx + 1} من ${exam.questions.length}` : `Question ${currentIdx + 1} of ${exam.questions.length}`}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] font-bold ${sectionMeta(q.section).className}`}
            >
              {sectionIcon(q.section, 12)} {sectionLabel(q.section)}
            </span>
          </div>
          <h3 dir="auto" className="text-base font-extrabold leading-relaxed text-white">
            {q.prompt}
          </h3>
        </div>

        {q.section !== 'writing' && q.options ? (
          <div className="space-y-2.5">
            {q.options.map((opt, oi) => {
              const selected = answers[q.id] === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  dir="auto"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-start text-sm transition ${
                    selected
                      ? 'border-violet-400 bg-violet-600/30 font-bold text-white shadow-md shadow-violet-600/20'
                      : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      selected ? 'border-violet-300 bg-violet-500 text-white' : 'border-white/20 text-slate-400'
                    }`}
                  >
                    {String.fromCharCode(65 + oi)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            rows={5}
            dir="auto"
            value={typeof answers[q.id] === 'string' ? String(answers[q.id]) : ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
            placeholder={isRTL ? 'اكتب إجابتك هنا...' : 'Write your response here...'}
            className="w-full rounded-xl border border-white/15 bg-white/[0.05] p-3.5 text-sm text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none"
          />
        )}

        {/* Prev / Next Navigation */}
        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <Button
            size="sm"
            variant="secondary"
            disabled={currentIdx === 0}
            onClick={() => { stopSpeech(); setCurrentIdx((i) => Math.max(0, i - 1)); }}
          >
            {isRTL ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            {isRTL ? 'السابق' : 'Previous'}
          </Button>

          {currentIdx < exam.questions.length - 1 ? (
            <Button
              size="sm"
              onClick={() => { stopSpeech(); setCurrentIdx((i) => Math.min(exam.questions.length - 1, i + 1)); }}
            >
              {isRTL ? 'التالي' : 'Next'}
              {isRTL ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
            </Button>
          ) : (
            <Button size="sm" disabled={grading} onClick={() => void handleSubmitExam()}>
              {grading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {isRTL ? 'إنهاء الامتحان والتصحيح' : 'Finish & Grade Exam'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
