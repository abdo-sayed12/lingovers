import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, Compass, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { ApiTimeoutError, generateStudyPlan, type StudyPlan } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { BRAND_NAME } from '@/config/constants';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import type { CEFRLevel } from '@/types';
import { dailyGoalForMinutes } from '@/lib/xp';

/** A plan the learner can start on when the model never answers. */
function buildFallbackPlan(input: {
  languageName: string;
  level: CEFRLevel;
  goal: string;
  dailyMinutes: number;
  fullJourney: boolean;
  isRTL: boolean;
}): StudyPlan {
  const { languageName, level, goal, dailyMinutes, fullJourney, isRTL } = input;
  const next: Record<string, CEFRLevel> = { A0: 'A1', A1: 'A2', A2: 'B1', B1: 'B2', B2: 'C1', C1: 'C1' };
  const week = (n: number, phase: string, tasks: string[]) => ({
    week: n,
    // The dashboard already badges the week number, so the title carries the phase.
    title: phase,
    focus: isRTL ? `أسبوع ${n} من 4` : `Week ${n} of 4`,
    tasks,
  });
  return {
    language: languageName,
    currentLevel: level,
    targetLevel: next[level] || 'A2',
    goal,
    dailyMinutes,
    fullJourney: Boolean(fullJourney),
    summary: isRTL
      ? `خطة أساسية لمدة ${dailyMinutes} دقيقة يومياً: مفردات وقواعد ومحادثة، خطوة بخطوة من مستواك الحالي.`
      : `A basic plan for ${dailyMinutes} minutes a day: vocabulary, grammar and speaking, step by step from your current level.`,
    focusSkills: isRTL
      ? ['المفردات', 'القواعد', 'الاستماع', 'التحدث']
      : ['Vocabulary', 'Grammar', 'Listening', 'Speaking'],
    generatedAt: new Date().toISOString(),
    engine: 'local',
    weeklyPlan: [
      week(
        1,
        isRTL ? 'الأساسيات والمفردات اليومية' : 'Foundations and everyday vocabulary',
        isRTL
          ? ['تعلّم 20 كلمة جديدة', 'درس قواعد قصير', 'استمع إلى حلقة واحدة', 'اكتب 3 جمل']
          : ['Learn 20 new words', 'One short grammar lesson', 'Listen to one episode', 'Write 3 sentences'],
      ),
      week(
        2,
        isRTL ? 'الجمل الكاملة والمحادثة' : 'Full sentences and conversation',
        isRTL
          ? ['تدرّب على 5 جمل كاملة', 'محادثة قصيرة مع المعلّم الذكي', 'اقرأ قصة قصيرة', 'راجع كلمات الأسبوع']
          : ['Practise 5 full sentences', 'A short conversation with the AI tutor', 'Read one short story', "Review the week's words"],
      ),
      week(
        3,
        isRTL ? 'الاستماع والقراءة' : 'Listening and reading',
        isRTL
          ? ['حلقتان استماع', 'قصة واحدة بفهم كامل', 'تدرّب على النطق', 'اختبار قصير']
          : ['Two listening episodes', 'One story read for full understanding', 'Speaking practice', 'A short quiz'],
      ),
      week(
        4,
        isRTL ? 'التثبيت والمراجعة' : 'Consolidation and review',
        isRTL
          ? ['مراجعة كل مفردات الشهر', 'محادثة أطول', 'كتابة نص قصير', 'اختبر مستواك']
          : ["Review the month's vocabulary", "A longer conversation", "Write a short text", "Take a level test"],
      ),
    ],
  };
}

const LEVEL_CHOICES: { level: CEFRLevel; titleAr: string; titleEn: string; subtitle: string; descAr: string; descEn: string }[] = [
  { level: 'A0', titleAr: 'من الصفر خالص (Pre-A1)', titleEn: 'Complete Beginner (Pre-A1)', subtitle: 'Complete Beginner', descAr: 'أول مرة أتعلم اللغة أو أعرف كلمات بسيطة جداً.', descEn: 'Brand new to this language or know only a few words.' },
  { level: 'A1', titleAr: 'مبتدئ (Elementary)', titleEn: 'Elementary (A1)', subtitle: 'Basic Phrases', descAr: 'أقدر أقدم نفسي وأفهم جمل قصيرة يومية.', descEn: 'Can introduce myself and understand short daily phrases.' },
  { level: 'A2', titleAr: 'فوق المبتدئ (Pre-Int)', titleEn: 'Pre-Intermediate (A2)', subtitle: 'Routine & Travel', descAr: 'أقدر أتكلم عن يومي، السفر، والتسوق ببساطة.', descEn: 'Can talk about daily routine, travel, and shopping.' },
  { level: 'B1', titleAr: 'متوسط (Intermediate)', titleEn: 'Intermediate (B1)', subtitle: 'Independent User', descAr: 'أقدر أتناقش في العمل والدراسة وأفهم القصص.', descEn: 'Can discuss work, study, and follow graded stories.' },
  { level: 'B2', titleAr: 'فوق المتوسط (Upper-Int)', titleEn: 'Upper-Intermediate (B2)', subtitle: 'Confident Fluency', descAr: 'أفهم الأفلام والبودكاست وأكتب مقالات واضحة.', descEn: 'Can follow films/podcasts and write clear essays.' },
  { level: 'C1', titleAr: 'متقدم (Advanced)', titleEn: 'Advanced (C1)', subtitle: 'Mastery & Exams', descAr: 'أتحدث بطلاقة وأجهّز لاختبارات احترافية.', descEn: 'Speak fluently and prepare for professional exams.' },
];

const GOALS = ['General Fluency', 'Work & Career', 'Travel & Conversation', 'IELTS / CEFR Certification'];
const MINUTES = [15, 30, 45, 60];

export default function Onboarding() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();

  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(profile?.activeLanguage.level || 'A0');
  const [fullJourney, setFullJourney] = useState(false);
  const [goal, setGoal] = useState(profile?.learning_goal || 'General Fluency');
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Without this the tab kept the sign-in title on the setup screen.
  usePageMeta({
    title: isRTL ? `إعداد خطتك | ${BRAND_NAME}` : `Set Up Your Plan | ${BRAND_NAME}`,
    description: isRTL
      ? 'اختار مستواك الحالي وهدفك اليومي، وسيبني لك الذكاء الاصطناعي خطة CEFR مخصصة.'
      : 'Choose your CEFR level and daily goal, and let AI build your personal study plan.',
    path: '/app/onboarding',
  });

  /** Saves a plan and moves the learner into the app. Throws only on a failed write. */
  const persistPlan = async (plan: StudyPlan, level: CEFRLevel) => {
    if (!profile) return;
    const { error: languageError } = await supabase.from('user_languages').upsert(
      {
        user_id: profile.id,
        language_code: profile.active_language,
        level,
        is_active: true,
      },
      { onConflict: 'user_id,language_code' },
    );
    if (languageError) throw new Error(languageError.message);

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        onboarding_completed: true,
        learning_goal: goal,
        study_plan: plan,
        daily_goal_xp: dailyGoalForMinutes(dailyMinutes),
      })
      .eq('id', profile.id);
    if (profileError) throw new Error(profileError.message);

    await refreshProfile();
    navigate('/app', { replace: true });
  };

  const handleBuildPlan = async () => {
    if (!profile) return;
    setGenerating(true);
    setError(null);
    setTimedOut(false);
    const level: CEFRLevel = fullJourney ? 'A0' : selectedLevel;
    try {
      const plan = await generateStudyPlan({
        locale: isRTL ? 'ar' : 'en',
        level,
        languageName: profile.activeLanguage.name,
        goal,
        dailyMinutes,
        fullJourney,
      });
      await persistPlan(plan, level);
    } catch (err: any) {
      if (err instanceof ApiTimeoutError) {
        setTimedOut(true);
        setError(
          isRTL
            ? 'استغرق إنشاء الخطة وقتاً أطول من المعتاد. جرّب مرة أخرى، أو ابدأ الآن بخطة أساسية وعدّلها لاحقاً.'
            : 'Building your plan took longer than expected. Try again, or start now with a basic plan and adjust it later.',
        );
      } else {
        setError(err?.message || (isRTL ? 'تعذر إنشاء خطتك الدراسية الآن. حاول مرة أخرى.' : 'Could not generate your study plan. Please try again.'));
      }
    } finally {
      setGenerating(false);
    }
  };

  /** Never trap a new learner on this screen: a local plan is enough to start. */
  const handleFallbackPlan = async () => {
    if (!profile) return;
    setGenerating(true);
    setError(null);
    const level: CEFRLevel = fullJourney ? 'A0' : selectedLevel;
    try {
      const plan = buildFallbackPlan({
        languageName: profile.activeLanguage.name,
        level,
        goal,
        dailyMinutes,
        fullJourney,
        isRTL,
      });
      await persistPlan(plan, level);
    } catch (err: any) {
      setError(err?.message || (isRTL ? 'تعذر حفظ خطتك الآن. حاول مرة أخرى.' : 'Could not save your plan. Please try again.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4 text-slate-100">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-3.5 py-1 text-xs font-bold text-violet-200">
          <Sparkles size={13} className="text-amber-300" /> PERSONALIZED CEFR SETUP
        </div>
        <h1 className="text-3xl font-extrabold text-white">
          {isRTL
            ? `أهلاً ${profile?.name}! اختار مستواك في ${profile?.activeLanguage.name}`
            : `Welcome ${profile?.name}! Choose your ${profile?.activeLanguage.name} level`}
        </h1>
        <p className="mt-2 text-slate-300">
          {isRTL
            ? 'اختار مستواك الحالي، أو ابدأ كل المستويات من الصفر، أو خد اختبار تحديد المستوى الشامل عشان الذكاء الاصطناعي يعملك خطة مخصصة.'
            : 'Pick your current CEFR level, start from A0 freely, or take the 18-question placement test for an AI study plan.'}
        </p>
      </div>

      {/* Placement Test CTA — Unified Cosmic Dark Glass */}
      <Card className="border border-violet-400/30 bg-gradient-to-r from-violet-600/20 via-[#15112a]/90 to-fuchsia-600/15 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-600/30">
              <ClipboardList size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {isRTL ? 'مش متأكد مستواك إيه بالظبط؟ (أو عاوز تقييم شامل)' : 'Not sure of your exact level?'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">
                {isRTL
                  ? 'خد اختبار تحديد المستوى الشامل (18 سؤال من A0 لحد C1) — هيحدد مستواك بدقة ويعملك خطة دراسية بالذكاء الاصطناعي تلقائياً.'
                  : 'Take our 18-question CEFR placement test (A0 → C1) to pinpoint your level and auto-build your AI plan.'}
              </p>
            </div>
          </div>
          <Button size="lg" onClick={() => navigate('/app/test')}>
            {isRTL ? 'ابدأ اختبار تحديد المستوى' : 'Start Placement Test'} <ArrowRight size={16} />
          </Button>
        </div>
      </Card>

      {/* Level selection grid — Unified Dark Glass */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">
            {isRTL ? 'أو اختار مستواك مباشرة:' : 'Or pick your level directly:'}
          </h2>
          <button
            type="button"
            onClick={() => setFullJourney((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
              fullJourney
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 shadow-lg shadow-emerald-500/15'
                : 'border-white/15 bg-white/[0.06] text-slate-200 hover:border-violet-400/50 hover:bg-white/10'
            }`}
          >
            <Compass size={14} />
            {fullJourney
              ? (isRTL ? '✓ وضع كل المستويات مفتوح (A0 → C1)' : '✓ All levels unlocked (A0 → C1)')
              : (isRTL ? 'عاوز أبدأ كل المستويات من الصفر بحرية (A0 → C1)' : 'Start all levels freely (A0 → C1)')}
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {LEVEL_CHOICES.map((item) => {
            const active = !fullJourney && selectedLevel === item.level;
            return (
              <button
                key={item.level}
                type="button"
                onClick={() => {
                  setFullJourney(false);
                  setSelectedLevel(item.level);
                }}
                className={`rounded-2xl border p-4 text-start transition-all ${
                  active
                    ? 'border-violet-400 bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 shadow-lg shadow-violet-600/20 ring-1 ring-violet-400/60'
                    : 'border-white/10 bg-[#131026]/85 hover:border-violet-400/40 hover:bg-[#1a1533]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <CEFRBadge level={item.level} size="lg" />
                  {active && <CheckCircle2 size={18} className="text-amber-300" />}
                </div>
                <div className="font-bold text-white">{isRTL ? item.titleAr : item.titleEn}</div>
                <div className="text-xs font-medium text-violet-300/80">{item.subtitle}</div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{isRTL ? item.descAr : item.descEn}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Goal & daily study minutes — Unified Dark Glass */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-white">
            {isRTL ? 'هدفك من تعلم اللغة' : 'Your learning goal'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  goal === g
                    ? 'border-violet-400 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/30'
                    : 'border-white/10 bg-white/[0.06] text-slate-200 hover:border-violet-400/40 hover:bg-white/10'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-white">
            {isRTL ? 'وقتك اليومي المتاح للمذاكرة' : 'Daily study time'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDailyMinutes(m)}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                  dailyMinutes === m
                    ? 'border-amber-400/60 bg-gradient-to-r from-violet-600 to-amber-500 text-white shadow-md'
                    : 'border-white/10 bg-white/[0.06] text-slate-200 hover:border-violet-400/40 hover:bg-white/10'
                }`}
              >
                {isRTL ? `${m} دقيقة / يوم` : `${m} min / day`}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {timedOut && (
          <Button size="lg" variant="ghost" onClick={() => void handleFallbackPlan()} disabled={generating}>
            {isRTL ? 'ابدأ بخطة أساسية الآن' : 'Start with a basic plan now'}
          </Button>
        )}
        <Button size="lg" onClick={() => void handleBuildPlan()} disabled={generating}>
          <Sparkles size={16} />
          {generating
            ? (isRTL ? 'جاري بناء خطتك بالذكاء الاصطناعي...' : 'Building your AI plan...')
            : (isRTL ? 'أنشئ خطتي الدراسية وابدأ الآن' : 'Create My Study Plan & Start')}
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
