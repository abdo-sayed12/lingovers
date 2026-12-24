import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ClipboardList, Clock, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { generateStudyPlan, type StudyPlan } from '@/lib/api';
import { recordActivity } from '@/lib/learning';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { formatTime } from '@/lib/utils';
import type { CEFRLevel } from '@/types';
import { XP } from '@/lib/xp';
import { Num } from '@/components/ui/Num';

const TIMER = 25 * 60;

interface QuestionRow {
  id: string;
  level: CEFRLevel;
  section: string;
  prompt: string;
  options: string[];
  answer_index: number;
}

export default function PlacementTest() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(TIMER);
  const [finished, setFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<StudyPlan | null>(null);

  useEffect(() => {
    supabase
      .from('placement_questions')
      .select('*')
      .order('sort_order')
      .then(({ data }) => {
        setQuestions((data || []) as QuestionRow[]);
      });
  }, []);

  useEffect(() => {
    if (!started || finished) return;
    const t = setInterval(() => setTimeLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [started, finished]);

  const handleSubmit = async () => {
    if (!profile || questions.length === 0) return;
    setSavingResult(true);
    const correct = questions.filter((q, i) => answers[i] === q.answer_index).length;
    const pct = Math.round((correct / questions.length) * 100);
    const estimated: CEFRLevel =
      pct >= 90 ? 'C1' : pct >= 73 ? 'B2' : pct >= 55 ? 'B1' : pct >= 36 ? 'A2' : pct >= 18 ? 'A1' : 'A0';

    try {
      await supabase.from('placement_attempts').insert({
        user_id: profile.id,
        language_code: profile.active_language,
        answers,
        score_pct: pct,
        estimated_level: estimated,
        time_spent_seconds: TIMER - timeLeft,
      });

      await supabase
        .from('user_languages')
        .upsert(
          { user_id: profile.id, language_code: profile.active_language, level: estimated, is_active: true },
          { onConflict: 'user_id,language_code' },
        );

      let plan: StudyPlan | null = null;
      try {
        plan = await generateStudyPlan({
        locale: isRTL ? 'ar' : 'en',
          level: estimated,
          languageName: profile.activeLanguage.name,
          goal: profile.learning_goal || 'General Fluency',
          dailyMinutes: 25,
          fullJourney: false,
        });
      } catch {
        plan = null;
      }

      await supabase
        .from('profiles')
        .update({
          onboarding_completed: true,
          ...(plan ? { study_plan: plan } : {}),
        })
        .eq('id', profile.id);

      setGeneratedPlan(plan);
      await recordActivity('placement_completed', XP.placementTest, `Placement: ${estimated}`, profile.active_language);
      await refreshProfile();
      setFinished(true);
    } finally {
      setSavingResult(false);
    }
  };

  if (questions.length === 0) {
    return <Card className="mx-auto max-w-3xl p-8 text-center text-sm text-slate-500">Loading placement test...</Card>;
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-primary to-purple-500 text-white">
            <ClipboardList size={28} />
          </div>
          <h1 className="mb-2 text-3xl font-bold">{profile?.activeLanguage.name || 'English'} Comprehensive Placement Test</h1>
          <p className="mb-6 text-slate-500">
            اختبار شامل من كل مستويات CEFR (A0 → C1). بعد الانتهاء بنحدد مستواك بدقة والذكاء الاصطناعي بيبني لك خطة مذاكرة مخصصة فورًا.
          </p>
          <div className="mb-6 grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
              <div className="text-2xl font-bold">{questions.length}</div>
              <div className="text-xs text-slate-500">Questions (A0–C1)</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
              <div className="text-2xl font-bold">25 min</div>
              <div className="text-xs text-slate-500">Time limit</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
              <div className="text-2xl font-bold">AI Plan</div>
              <div className="text-xs text-slate-500">+25 XP & Roadmap</div>
            </div>
          </div>
          <Button size="lg" onClick={() => setStarted(true)}>
            Start Comprehensive Test <ArrowRight size={16} />
          </Button>
        </Card>
      </div>
    );
  }

  if (finished) {
    const correct = questions.filter((q, i) => answers[i] === q.answer_index).length;
    const pct = Math.round((correct / questions.length) * 100);
    const estimated: CEFRLevel =
      pct >= 90 ? 'C1' : pct >= 73 ? 'B2' : pct >= 55 ? 'B1' : pct >= 36 ? 'A2' : pct >= 18 ? 'A1' : 'A0';

    const sections = Array.from(new Set(questions.map((q) => q.section))).map((sec) => {
      const qs = questions.map((q, idx) => ({ q, idx })).filter((x) => x.q.section === sec);
      const secCorrect = qs.filter((x) => answers[x.idx] === x.q.answer_index).length;
      return { sec, pct: Math.round((secCorrect / qs.length) * 100) };
    });

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card className="p-8 text-center">
          <div className="mb-3 text-6xl">🎉</div>
          <h1 className="text-3xl font-bold">Test Complete!</h1>
          <p className="mb-6 mt-2 text-slate-500">
            You answered <Num>{correct} of {questions.length}</Num> questions correctly. Your CEFR level and AI Study Plan are saved!
          </p>
          <div className="mb-6 inline-block rounded-2xl border border-violet-400/30 bg-violet-500/15 p-6">
            <CEFRBadge level={estimated} size="lg" />
            <div className="mt-2 text-4xl font-bold"><Num>{pct}%</Num></div>
            <div className="text-sm text-slate-500">Verified CEFR Level</div>
          </div>

          <div className="mx-auto mb-6 max-w-md space-y-2 text-left">
            {sections.map((s) => (
              <div key={s.sec}>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span>{s.sec}</span>
                  <span><Num>{s.pct}%</Num></span>
                </div>
                <ProgressBar value={s.pct} color="bg-brand-accent" />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => navigate('/app')}>
              Go to My AI Study Plan <ArrowRight size={15} />
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setStarted(false);
                setFinished(false);
                setAnswers({});
                setCurrentQ(0);
                setTimeLeft(TIMER);
              }}
            >
              Retake Test
            </Button>
          </div>
        </Card>

        {generatedPlan && (
          <Card className="p-6">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-brand-primary">
              <Sparkles size={14} /> Your New AI Study Plan
            </div>
            <p className="mb-4 text-sm text-slate-600">{generatedPlan.summary}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {generatedPlan.weeklyPlan.map((w) => (
                <div key={w.week} className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
                  <div className="text-xs font-bold text-brand-primary">Week {w.week}</div>
                  <div className="font-bold">{w.title}</div>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {w.tasks.map((t, idx) => (
                      <li key={idx}>• {t}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  }

  const q = questions[currentQ];
  const selected = answers[currentQ];
  const progress = ((currentQ + 1) / questions.length) * 100;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-500">
            QUESTION <Num>{currentQ + 1} OF {questions.length}</Num> · <Num>{Math.round(progress)}%</Num> COMPLETED
          </div>
          <div className="mt-2 w-64">
            <ProgressBar value={progress} color="bg-amber-500" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700">
          <Clock size={14} /> {formatTime(timeLeft)} remaining
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-xs font-semibold uppercase text-slate-500">
              Section: {q.section} · Question {currentQ + 1}
            </div>
            <CEFRBadge level={q.level} />
          </div>
          <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.06] p-5">
            <p className="mb-2 text-sm text-slate-300">Choose the correct option:</p>
            <p className="text-lg font-semibold leading-relaxed text-white">"{q.prompt}"</p>
          </div>
          <div className="space-y-2">
            {q.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => setAnswers({ ...answers, [currentQ]: i })}
                className={`flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                  selected === i ? 'border-violet-400 bg-violet-500/20 text-white' : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-violet-400/60'
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 text-xs font-bold ${
                    selected === i ? 'border-violet-400 bg-violet-600 text-white' : 'border-white/20 text-slate-300'
                  }`}
                >
                  {String.fromCharCode(65 + i)}
                </div>
                <span dir="auto" className="text-sm font-medium">{opt}</span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <Button variant="secondary" onClick={() => setCurrentQ(Math.max(0, currentQ - 1))} disabled={currentQ === 0}>
              <ArrowLeft size={14} /> Previous
            </Button>
            {currentQ === questions.length - 1 ? (
              <Button onClick={() => void handleSubmit()} disabled={savingResult || selected === undefined}>
                {savingResult ? 'Generating AI Plan...' : 'Submit Test'} <Check size={14} />
              </Button>
            ) : (
              <Button onClick={() => setCurrentQ(currentQ + 1)} disabled={selected === undefined}>
                Next Question <ArrowRight size={14} />
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 flex items-center gap-2 font-bold">
            <Sparkles size={16} className="text-brand-primary" /> Question Matrix (<Num>{Object.keys(answers).length}/{questions.length}</Num>)
          </h3>
          <div className="grid grid-cols-6 gap-1.5">
            {questions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentQ(i)}
                className={`aspect-square rounded-lg text-xs font-semibold ${
                  i === currentQ
                    ? 'bg-brand-primary text-white'
                    : answers[i] !== undefined
                      ? 'bg-violet-500/25 text-violet-200'
                      : 'bg-white/10 text-slate-300'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
