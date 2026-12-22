import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, Compass, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { generateStudyPlan } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import type { CEFRLevel } from '@/types';

const LEVEL_CHOICES: { level: CEFRLevel; title: string; subtitle: string; desc: string }[] = [
  { level: 'A0', title: 'من الصفر خالص (Pre-A1)', subtitle: 'Complete Beginner', desc: 'أول مرة أتعلم اللغة أو أعرف كلمات بسيطة جدًا.' },
  { level: 'A1', title: 'مبتدئ (Elementary)', subtitle: 'Basic Phrases', desc: 'أقدر أقدم نفسي وأفهم جمل قصيرة يومية.' },
  { level: 'A2', title: 'فوق المبتدئ (Pre-Int)', subtitle: 'Routine & Travel', desc: 'أقدر أتكلم عن يومي، السفر، والتسوق ببساطة.' },
  { level: 'B1', title: 'متوسط (Intermediate)', subtitle: 'Independent User', desc: 'أقدر أتناقش في العمل والدراسة وأفهم القصص.' },
  { level: 'B2', title: 'فوق المتوسط (Upper-Int)', subtitle: 'Confident Fluency', desc: 'أفهم الأفلام والبودكاست وأكتب مقالات واضحة.' },
  { level: 'C1', title: 'متقدم (Advanced)', subtitle: 'Mastery & Exams', desc: 'أتحدث بطلاقة وأجهّز لشهادات احترافية.' },
];

const GOALS = ['General Fluency', 'Work & Career', 'Travel & Conversation', 'IELTS / CEFR Certification'];
const MINUTES = [15, 30, 45, 60];

export default function Onboarding() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(profile?.activeLanguage.level || 'A0');
  const [fullJourney, setFullJourney] = useState(false);
  const [goal, setGoal] = useState(profile?.learning_goal || 'General Fluency');
  const [dailyMinutes, setDailyMinutes] = useState(20);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBuildPlan = async () => {
    if (!profile) return;
    setGenerating(true);
    setError(null);
    try {
      const plan = await generateStudyPlan({
        level: fullJourney ? 'A0' : selectedLevel,
        languageName: profile.activeLanguage.name,
        goal,
        dailyMinutes,
        fullJourney,
      });

      await supabase
        .from('user_languages')
        .upsert(
          {
            user_id: profile.id,
            language_code: profile.active_language,
            level: fullJourney ? 'A0' : selectedLevel,
            is_active: true,
          },
          { onConflict: 'user_id,language_code' },
        );

      await supabase
        .from('profiles')
        .update({
          onboarding_completed: true,
          learning_goal: goal,
          study_plan: plan,
          daily_goal_xp: Math.max(30, dailyMinutes * 2),
        })
        .eq('id', profile.id);

      await refreshProfile();
      navigate('/app', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not generate your study plan. Make sure the backend server is running.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4">
      <div className="text-center">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-brand-primary">
          <Sparkles size={13} /> PERSONALIZED CEFR SETUP
        </div>
        <h1 className="text-3xl font-bold">
          أهلاً {profile?.name}! اختار مستواك في {profile?.activeLanguage.flag} {profile?.activeLanguage.name}
        </h1>
        <p className="mt-2 text-slate-500">
          اختار مستواك الحالي، أو ابدأ كل المستويات من الصفر، أو خد اختبار تحديد المستوى الشامل عشان الذكاء الاصطناعي يعملك خطة مخصصة.
        </p>
      </div>

      {/* Not sure? Comprehensive Placement Test CTA */}
      <Card className="border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-teal-50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-brand-primary text-white">
              <ClipboardList size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold">مش متأكد مستواك إيه بالظبط؟ (أو عاوز تقييم شامل)</h2>
              <p className="mt-0.5 text-sm text-slate-600">
                خد اختبار تحديد المستوى الشامل (18 سؤال من A0 لحد C1) — هيحدد مستواك بدقة ويعملك خطة دراسية بالذكاء الاصطناعي تلقائيًا.
              </p>
            </div>
          </div>
          <Button size="lg" onClick={() => navigate('/app/test')}>
            ابدأ اختبار تحديد المستوى <ArrowRight size={16} />
          </Button>
        </div>
      </Card>

      {/* Level selection grid */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">أو اختار مستواك مباشرة:</h2>
          <button
            type="button"
            onClick={() => setFullJourney((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
              fullJourney
                ? 'border-brand-accent bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-brand-accent'
            }`}
          >
            <Compass size={14} />
            {fullJourney ? '✓ وضع كل المستويات مفتوح (A0 → C1)' : 'عاوز أبدأ كل المستويات من الصفر بحرية (A0 → C1)'}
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
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  active
                    ? 'border-brand-primary bg-indigo-50/70 shadow-md'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <CEFRBadge level={item.level} size="lg" />
                  {active && <CheckCircle2 size={18} className="text-brand-primary" />}
                </div>
                <div className="font-bold text-slate-900">{item.title}</div>
                <div className="text-xs font-medium text-slate-400">{item.subtitle}</div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Goal & daily study minutes */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold">هدفك من تعلم اللغة</h3>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  goal === g ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold">وقتك اليومي المتاح للمذاكرة</h3>
          <div className="flex flex-wrap gap-2">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDailyMinutes(m)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                  dailyMinutes === m ? 'bg-brand-accent text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {m} دقيقة / يوم
              </button>
            ))}
          </div>
        </Card>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex justify-end">
        <Button size="lg" onClick={() => void handleBuildPlan()} disabled={generating}>
          <Sparkles size={16} />
          {generating ? 'جاري بناء خطتك بالذكاء الاصطناعي...' : 'أنشئ خطتي الدراسية وابدأ الآن'}
          <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  );
}
