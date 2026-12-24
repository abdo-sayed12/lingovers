import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Award, BookMarked, BookOpen, CheckCircle2, ChevronRight, Clock, Flame,
  GraduationCap, Hand, Headphones, Mic, PenLine, RefreshCw, Sparkles, X, Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { flagUrl, useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { recordActivity } from '@/lib/learning';
import { getCertificatePolicy } from '@/lib/certificates';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { StatCard } from '@/components/ui/StatCard';
import { Num } from '@/components/ui/Num';
import { XP, DEFAULT_DAILY_GOAL_XP } from '@/lib/xp';

interface VocabCard {
  id: string;
  word: string;
  ipa: string | null;
  meaning: string | null;
  pos: string | null;
  interval_days: number;
  repetitions: number;
  ease_factor: number;
}

interface DashboardStats {
  xpToday: number;
  activitiesToday: number;
  storiesCompleted: number;
  listeningMinutes: number;
  vocabularyCount: number;
  dueCards: VocabCard[];
  nextStory: { id: string; title: string; level: string; genre: string; audio_minutes: number } | null;
  doneToday: { reading: boolean; listening: boolean; writing: boolean; speaking: boolean };
}

export default function Dashboard() {
  const { profile, refreshProfile } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  // The earning rule comes from the API; the banner must never assume a number
  // of its own, or it can disagree with the button on the language card.
  const [certificateThreshold, setCertificateThreshold] = useState<number | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    getCertificatePolicy()
      .then((policy) => setCertificateThreshold(policy.threshold))
      .catch(() => setCertificateThreshold(null));
  }, []);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const todayIso = new Date().toISOString().slice(0, 10);
      const langCode = profile!.active_language;

      const [activityResult, progressResult, { data: stories }, { data: vocabRows }] = await Promise.all([
        // Language-aware queries; the fallback keeps the dashboard working on a
        // database where migration 005 has not been applied yet.
        supabase
          .from('activity_log')
          .select('action, xp, created_at, language_code')
          .eq('user_id', profile!.id)
          .gte('created_at', `${todayIso}T00:00:00Z`)
          .then((res) =>
            res.error
              ? supabase
                  .from('activity_log')
                  .select('action, xp, created_at')
                  .eq('user_id', profile!.id)
                  .gte('created_at', `${todayIso}T00:00:00Z`)
                  .then((fallback) => ({ rows: fallback.data || [], scoped: false }))
              : { rows: res.data || [], scoped: true },
          ),
        supabase
          .from('user_progress')
          .select('content_type, content_id, status, time_spent_seconds, language_code')
          .eq('user_id', profile!.id)
          .then((res) =>
            res.error
              ? supabase
                  .from('user_progress')
                  .select('content_type, content_id, status, time_spent_seconds')
                  .eq('user_id', profile!.id)
                  .then((fallback) => ({ rows: fallback.data || [], scoped: false }))
              : { rows: res.data || [], scoped: true },
          ),
        supabase.from('stories').select('id, title, level, genre, audio_minutes').eq('language_code', langCode),
        supabase.from('vocabulary').select('*').eq('user_id', profile!.id).eq('language_code', langCode),
      ]);

      if (!mounted) return;

      // Only this language's practice counts on this language's dashboard.
      const activityRows = activityResult.scoped
        ? activityResult.rows.filter((r: any) => r.language_code === langCode)
        : activityResult.rows;
      const progressRows = progressResult.scoped
        ? progressResult.rows.filter((r: any) => r.language_code === langCode)
        : progressResult.rows;

      const xpToday = activityRows.reduce((s: number, r: any) => s + (r.xp || 0), 0);
      const actions = new Set(activityRows.map((r: any) => r.action));
      const completedStoryIds = new Set(
        (progressRows || []).filter((p: any) => p.content_type === 'story' && p.status === 'completed').map((p: any) => p.content_id),
      );
      const storyIdsForLang = new Set((stories || []).map((s: any) => s.id));
      const storiesCompleted = [...completedStoryIds].filter((id) => storyIdsForLang.has(id)).length;

      const listeningSeconds = (progressRows || [])
        .filter((p: any) => p.content_type === 'podcast')
        .reduce((s: number, p: any) => s + (p.time_spent_seconds || 0), 0);
      const nowIso = new Date().toISOString();
      const dueCards = (vocabRows || []).filter((v: any) => !v.next_review_at || v.next_review_at <= nowIso) as VocabCard[];
      const nextStory = (stories || []).find((s: any) => !completedStoryIds.has(s.id)) || (stories || [])[0] || null;

      setStats({
        xpToday,
        activitiesToday: activityRows.length,
        storiesCompleted,
        listeningMinutes: Math.round(listeningSeconds / 60),
        vocabularyCount: (vocabRows || []).length,
        dueCards,
        nextStory,
        doneToday: {
          reading: actions.has('reading_completed'),
          listening: actions.has('listening_quiz'),
          writing: actions.has('writing_analysis'),
          speaking: actions.has('speaking_practice'),
        },
      });
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [profile]);

  if (profile && !profile.onboarding_completed) {
    return <Navigate to="/app/onboarding" replace />;
  }

  const handleGradeCard = async (quality: number) => {
    const card = stats?.dueCards[cardIdx];
    if (!card) return;
    let reps = card.repetitions || 0;
    let interval = card.interval_days || 0;
    let ease = Number(card.ease_factor) || 2.5;
    if (quality < 3) {
      reps = 0;
      interval = 1;
    } else {
      reps += 1;
      interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(Math.max(1, interval) * ease);
      ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    }
    const nextReview = new Date(Date.now() + interval * 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from('vocabulary')
      .update({ repetitions: reps, interval_days: interval, ease_factor: ease, next_review_at: nextReview })
      .eq('id', card.id);

    setRevealed(false);
    if (cardIdx + 1 >= (stats?.dueCards.length || 0)) {
      await recordActivity('vocab_review', XP.vocabReview, 'Reviewed flashcards', profile?.active_language);
      await refreshProfile();
      setReviewOpen(false);
      setCardIdx(0);
    } else {
      setCardIdx((i) => i + 1);
    }
  };

  const dailyGoal = profile?.daily_goal_xp || DEFAULT_DAILY_GOAL_XP;
  const xpToday = stats?.xpToday ?? 0;
  const dailyPct = Math.min(100, Math.round((xpToday / dailyGoal) * 100));
  const initial = (profile?.name || 'L').charAt(0).toUpperCase();
  const activeLang = profile?.activeLanguage;
  const studyPlan = profile?.study_plan;

  const practiceItems = [
    { icon: Headphones, title: t('nav.listening'), sub: '5 min · 15 XP', to: '/app/listening', color: 'bg-teal-500/20 text-teal-300', done: stats?.doneToday.listening },
    { icon: Mic, title: t('nav.speaking'), sub: '8 min · 15 XP', to: '/app/speaking', color: 'bg-amber-500/20 text-amber-300', done: stats?.doneToday.speaking },
    { icon: BookOpen, title: stats?.nextStory ? stats.nextStory.title : t('nav.reading'), sub: '10 min · 20 XP', to: stats?.nextStory ? `/app/reading/${stats.nextStory.id}` : '/app/reading', color: 'bg-violet-500/20 text-violet-300', done: stats?.doneToday.reading },
    { icon: PenLine, title: t('nav.writing'), sub: '10 min · 10 XP', to: '/app/writing', color: 'bg-fuchsia-500/20 text-fuchsia-300', done: stats?.doneToday.writing },
  ];

  const activeCard = stats?.dueCards[cardIdx];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-xl font-black text-white shadow-lg shadow-violet-500/30">
            {initial}
          </div>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-white">
              {t('dash.hi')} {profile?.name || 'Learner'} <Hand size={22} className="inline-block align-[-4px] text-amber-300" aria-hidden />
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
              <CEFRBadge level={activeLang?.level || 'A0'} />
              <img src={flagUrl(activeLang?.code || 'en')} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
              <span>{activeLang?.name || 'English'}</span>
              <span>·</span>
              <span>
                {t('dash.plan')}: <strong className="capitalize text-violet-300">{profile?.plan || 'spark'}</strong>
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/app/onboarding')}>
            <RefreshCw size={14} /> {t('dash.changeLevel')}
          </Button>
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/25 bg-amber-500/15 px-3.5 py-2 text-sm font-bold text-amber-300">
            <Flame size={14} className="fill-amber-400" /> {activeLang?.streakDays ?? 0} {t('dash.dayStreak')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-lg font-bold text-white">{t('dash.dailyProgress')}</h2>
          <p className="text-sm text-slate-400">
            {stats?.activitiesToday ?? 0} {t('dash.activitiesToday')}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <ProgressRing value={dailyPct} size={120} stroke={10} />
            <div className="min-w-[180px] flex-1">
              <div className="text-lg font-bold text-white">
                {dailyPct >= 100 ? t('dash.goalReached') : t('dash.keepGoing')}
              </div>
              <div className="mt-1 text-sm text-slate-400">
                <Num>{xpToday} / {dailyGoal} XP</Num>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                <Num>+{xpToday}</Num> {t('dash.xpToday')}
              </div>
            </div>
          </div>
        </Card>

        <Card className="border-violet-400/25 bg-gradient-to-br from-violet-600/35 via-fuchsia-600/25 to-amber-500/15 p-6 text-white">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
            <Sparkles size={14} /> {t('dash.aiStudyPlan')} ·{' '}
            <Num>{studyPlan?.currentLevel || activeLang?.level} → {studyPlan?.targetLevel || 'C1'}</Num>
          </div>
          <h3 className="mb-1 text-xl font-bold">{studyPlan?.goal || t('dash.aiStudyPlan')}</h3>
          <p className="mb-5 line-clamp-3 text-sm text-slate-200">
            {studyPlan?.summary || (isRTL ? 'خطة ذكية مخصصة لمستواك وأهدافك اليومية.' : 'Personalized CEFR roadmap tailored to your daily goal.')}
          </p>
          <Button variant="primary" size="sm" onClick={() => navigate('/app/roadmap')}>
            {t('dash.openRoadmap')} <ArrowRight size={14} />
          </Button>
        </Card>
      </div>

      {/* Saved AI Weekly Plan — Dark Cosmic Glass (no white boxes!) */}
      {studyPlan?.weeklyPlan && studyPlan.weeklyPlan.length > 0 && (
        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-violet-300">
                <Sparkles size={14} className="text-amber-400" /> {t('dash.weeklyPlanTitle')} ({studyPlan.dailyMinutes} min/day)
              </div>
              <p className="mt-1 text-sm text-slate-400">{studyPlan.summary}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {studyPlan.focusSkills?.map((skill) => (
                <span key={skill} className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {studyPlan.weeklyPlan.map((w) => (
              <div key={w.week} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all hover:border-violet-400/40">
                <div className="text-xs font-bold text-amber-300">
                  {t('dash.week')} {w.week}
                </div>
                <div className="mt-0.5 font-bold text-white">{w.title}</div>
                <div className="mt-0.5 text-xs text-slate-400">{w.focus}</div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                  {w.tasks.map((task, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-violet-400">•</span>
                      <span>{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={BookOpen}
          label={t('dash.storiesCompleted')}
          value={String(Math.max(stats?.storiesCompleted ?? 0, activeLang?.lessonsCompleted ?? 0))}
          sub={<>{activeLang?.name || ''} · <Num>{activeLang?.progress ?? 0}%</Num></>}
        />
        <StatCard icon={Headphones} label={t('dash.listeningTime')} value={<Num>{stats?.listeningMinutes ?? 0}m</Num>} sub={t('dash.synced')} />
        <StatCard icon={Zap} label={t('dash.totalXp')} value={(activeLang?.xpTotal ?? 0).toLocaleString()} sub={activeLang?.name || t('dash.allTime')} />
        <StatCard icon={GraduationCap} label={t('dash.savedWords')} value={String(stats?.vocabularyCount ?? 0)} sub={<><Num>{stats?.dueCards.length ?? 0}</Num> {t('dash.dueReview')}</>} />
      </div>

      {activeLang && certificateThreshold !== null && activeLang.progress >= certificateThreshold && (
        <Card className="border-amber-400/35 bg-gradient-to-r from-amber-500/20 via-violet-600/20 to-emerald-500/15 p-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
                <Award size={24} />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {isRTL ? <>إنجاز <Num>{activeLang.progress}%</Num> في {activeLang.name}</> : <><Num>{activeLang.progress}%</Num> Completed in {activeLang.name}</>}
                </div>
                <div className="mt-0.5 text-base font-extrabold text-white">
                  {isRTL ? 'شهادة إتمامك جاهزة للعرض والتحميل (PDF)' : 'Your certificate of completion is ready (PDF)'}
                </div>
              </div>
            </div>
            <Button size="sm" onClick={() => navigate(`/app/certificate/${activeLang.code}`)}>
              <Award size={15} /> {isRTL ? 'عرض وتحميل الشهادة' : 'View & Download Certificate'}
            </Button>
          </div>
        </Card>
      )}

      {stats?.nextStory && (
        <Card className="border-violet-400/30 bg-gradient-to-r from-violet-600/30 via-indigo-900/50 to-fuchsia-600/25 p-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-1 text-xs font-bold uppercase text-amber-300">
                {t('dash.continueReading')} · {stats.nextStory.genre}
              </div>
              <h2 className="text-2xl font-bold">{stats.nextStory.title}</h2>
              <div className="mt-3 flex items-center gap-4 text-sm text-slate-200">
                <span className="flex items-center gap-1"><Clock size={14} /> <Num>{stats.nextStory.audio_minutes} min</Num></span>
                <span className="flex items-center gap-1"><Zap size={14} /> <Num>+20 XP</Num></span>
                <span className="flex items-center gap-1"><GraduationCap size={14} /> CEFR {stats.nextStory.level}</span>
              </div>
            </div>
            <Button onClick={() => navigate(`/app/reading/${stats.nextStory!.id}`)}>
              {t('dash.readStory')} <ArrowRight size={14} />
            </Button>
          </div>
        </Card>
      )}

      <div>
        <h2 className="mb-3 text-lg font-bold text-white">{t('dash.dailyPractice')}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {practiceItems.map((item, i) => (
            <Card key={i} className="cursor-pointer p-5 transition-all hover:border-violet-400/50 hover:bg-white/[0.06]" onClick={() => navigate(item.to)}>
              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                <item.icon size={20} />
              </div>
              <h3 className="line-clamp-1 font-bold text-white">{item.title}</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                <Num>{item.sub}</Num>
              </p>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-violet-300">
                {item.done ? (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 size={13} /> {t('dash.doneToday')}
                  </span>
                ) : (
                  <>
                    {t('dash.start')} <ArrowRight size={12} />
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>

      <Card
        className="flex cursor-pointer items-center gap-4 p-5 transition-all hover:border-violet-400/40"
        onClick={() => {
          if (stats && stats.dueCards.length > 0) {
            setCardIdx(0);
            setRevealed(false);
            setReviewOpen(true);
          } else {
            navigate('/app/listening');
          }
        }}
      >
        <BookMarked size={22} className="text-violet-400" />
        <div className="flex-1">
          <div className="font-bold text-white">
            {t('dash.vocabDeck')}: {stats?.vocabularyCount ?? 0}
          </div>
          <div className="text-sm text-slate-400">
            {stats && stats.dueCards.length > 0
              ? `${stats.dueCards.length} ${t('dash.dueReview')}`
              : isRTL ? 'اضغط على أي كلمة في القراءة أو الاستماع لحفظها هنا' : 'Click words in Reading or Listening to build your deck'}
          </div>
        </div>
        <ChevronRight size={18} className="text-slate-400" />
      </Card>

      {reviewOpen && activeCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setReviewOpen(false)}>
          <Card className="w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-violet-300">
                {/* dir="ltr" keeps the ratio reading position / total in both
                    directions; bidi used to flip it to "26 / 2" in Arabic. */}
                <Num>{cardIdx + 1} / {stats!.dueCards.length}</Num>
              </span>
              <button onClick={() => setReviewOpen(false)} aria-label={isRTL ? 'إغلاق المراجعة' : 'Close review'}>
                <X size={18} className="text-slate-400" />
              </button>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
              <div className="text-3xl font-bold text-white">{activeCard.word}</div>
              {activeCard.ipa && <div className="mt-1 text-sm italic text-slate-400">{activeCard.ipa}</div>}
              {revealed ? (
                <div className="mt-5 border-t border-white/10 pt-4 text-sm text-slate-200">
                  {activeCard.meaning || (isRTL ? 'لا يوجد معنى محفوظ.' : 'No definition saved.')}
                </div>
              ) : (
                <Button size="sm" className="mt-5" onClick={() => setRevealed(true)}>
                  {isRTL ? 'إظهار المعنى' : 'Show Meaning'}
                </Button>
              )}
            </div>
            {revealed && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Button size="sm" variant="secondary" onClick={() => void handleGradeCard(2)}>{isRTL ? 'مرة أخرى' : 'Again'}</Button>
                <Button size="sm" variant="primary" onClick={() => void handleGradeCard(4)}>{isRTL ? 'جيد' : 'Good'}</Button>
                <Button size="sm" variant="accent" onClick={() => void handleGradeCard(5)}>{isRTL ? 'سهل' : 'Easy'}</Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
