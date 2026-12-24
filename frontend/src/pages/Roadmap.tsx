import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, Headphones, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { flagUrl, useI18n } from '@/context/I18nContext';
import { cachedQuery } from '@/lib/cache';
import { supabase } from '@/lib/supabase';
import { bumpSkill, levelIndex, recalculateLanguageProgress, recordActivity } from '@/lib/learning';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatCard } from '@/components/ui/StatCard';
import { Num } from '@/components/ui/Num';
import type { CEFRLevel } from '@/types';

interface CEFRUnit {
  id: string;
  level: CEFRLevel;
  unit_number: number;
  title: string;
  can_do: string;
  grammar_focus: string;
  vocab_theme: string;
  xp_reward: number;
}

interface LevelItem {
  level: CEFRLevel;
  title: string;
  description: string;
  /** Weighted across the three tracks, the same weights lib/progress.ts uses. */
  progress: number;
  completedUnits: number;
  totalUnits: number;
  completedStories: number;
  totalStories: number;
  completedPodcasts: number;
  totalPodcasts: number;
  /** True only when every unit, story and podcast of the level is completed. */
  complete: boolean;
  status: 'done' | 'active' | 'open';
  units: CEFRUnit[];
}

export default function Roadmap() {
  const { profile, refreshProfile } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const [levels, setLevels] = useState<LevelItem[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>(profile?.activeLanguage.level || 'A0');
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [busyUnit, setBusyUnit] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const langCode = profile!.active_language;
      const currentIdx = levelIndex(profile!.activeLanguage.level);

      const [levelRows, unitRows, { data: stories }, { data: podcasts }, { data: progress }] =
        await Promise.all([
          cachedQuery('public:levels', 15 * 60 * 1000, async () => {
            const { data } = await supabase.from('levels').select('level, title, description, sort_order').order('sort_order');
            return data || [];
          }),
          // Units belong to the learner's active language (migration 013). The cache
          // key carries the language, or the first language opened would be served
          // to every other one for fifteen minutes.
          cachedQuery(`public:cefr_units:${langCode}`, 15 * 60 * 1000, async () => {
            const { data } = await supabase
              .from('cefr_units')
              .select('id, level, unit_number, title, can_do, grammar_focus, vocab_theme, xp_reward')
              .eq('language_code', langCode)
              .order('unit_number');
            return data || [];
          }),
          supabase.from('stories').select('id, level').eq('language_code', langCode),
          supabase.from('podcasts').select('id, level').eq('language_code', langCode),
          // Completions count for the language they were recorded in.
          supabase
            .from('user_progress')
            .select('content_id, status, language_code')
            .eq('user_id', profile!.id)
            .eq('status', 'completed')
            .then((res) =>
              res.error
                ? supabase
                    .from('user_progress')
                    .select('content_id, status')
                    .eq('user_id', profile!.id)
                    .eq('status', 'completed')
                    .then((fallback) => ({ data: fallback.data || [] }))
                : { data: (res.data || []).filter((p: any) => !p.language_code || p.language_code === langCode) },
            ),
        ]);

      if (!mounted) return;

      const doneSet = new Set((progress || []).map((p: any) => p.content_id));
      setCompletedIds(doneSet);

      const mapped: LevelItem[] = (levelRows || []).map((lv: any, idx: number) => {
        const lvUnits = (unitRows || []).filter((u: any) => u.level === lv.level) as CEFRUnit[];
        const lvStories = (stories || []).filter((s: any) => s.level === lv.level);
        const lvPodcasts = (podcasts || []).filter((p: any) => p.level === lv.level);
        const completedUnits = lvUnits.filter((u) => doneSet.has(u.id)).length;
        const completedStories = lvStories.filter((s: any) => doneSet.has(s.id)).length;
        const completedPodcasts = lvPodcasts.filter((p: any) => doneSet.has(p.id)).length;

        // A level's progress is the weighted share of its own material, the same
        // way the database measures it: unit 20, story 20, podcast 15. Counting
        // every completed item as a unit is what made three units plus a story
        // plus a podcast read as five completed units.
        const totalWeight = lvUnits.length * 20 + lvStories.length * 20 + lvPodcasts.length * 15;
        const doneWeight = completedUnits * 20 + completedStories * 20 + completedPodcasts * 15;
        const progressPct = totalWeight > 0 ? Math.round((doneWeight / totalWeight) * 100) : 0;
        const complete = totalWeight > 0 && doneWeight === totalWeight;
        const status: 'done' | 'active' | 'open' = complete ? 'done' : idx === currentIdx ? 'active' : 'open';

        return {
          level: lv.level as CEFRLevel,
          title: lv.title,
          description: lv.description,
          progress: progressPct,
          completedUnits,
          totalUnits: lvUnits.length,
          completedStories,
          totalStories: lvStories.length,
          completedPodcasts,
          totalPodcasts: lvPodcasts.length,
          complete,
          status,
          units: lvUnits,
        };
      });

      setLevels(mapped);
      setLoading(false);
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [profile]);

  const handleCompleteUnit = async (unit: CEFRUnit) => {
    if (!profile || busyUnit === unit.id) return;
    const wasDone = completedIds.has(unit.id);
    // Optimistic UI update immediately
    if (!wasDone) {
      setCompletedIds((prev) => new Set(prev).add(unit.id));
    }
    setBusyUnit(unit.id);
    try {
      const { error } = await supabase.from('user_progress').upsert(
        {
          user_id: profile.id,
          content_type: 'unit',
          content_id: unit.id,
          status: 'completed',
          progress_pct: 100,
          score: 100,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,content_type,content_id' },
      );
      if (error) throw error;

      if (!wasDone) {
        await Promise.allSettled([
          recordActivity('cefr_unit_completed', unit.xp_reward, `${unit.level} Unit ${unit.unit_number}: ${unit.title}`, profile.active_language),
          // A finished unit is part of the language's progress, so the certificate
          // bar has to move when one is completed.
          recalculateLanguageProgress(profile.id, profile.active_language),
          bumpSkill(profile.id, profile.active_language, unit.level, 'reading', 6),
        ]);
        await refreshProfile();
      }
    } catch {
      // Roll back optimistic state on error
      if (!wasDone) {
        setCompletedIds((prev) => {
          const next = new Set(prev);
          next.delete(unit.id);
          return next;
        });
      }
    } finally {
      setBusyUnit(null);
    }
  };

  const activeLevelObj = levels.find((l) => l.level === selectedLevel) || levels[0];
  // A level counts as completed only when all three tracks are; a unit counts as
  // completed only when it is a unit.
  const completedLevelsCount = levels.filter((l) => l.complete).length;
  const unitIdSet = new Set(levels.flatMap((l) => l.units.map((u) => u.id)));
  const completedUnitCount = [...completedIds].filter((id) => unitIdSet.has(id)).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="pt-2 text-3xl font-extrabold leading-snug text-white">{t('roadmap.title')}</h1>
          <p className="mt-1 flex items-center gap-2 text-slate-400">
            <img src={flagUrl(profile?.activeLanguage.code || 'en')} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
            <span>{profile?.activeLanguage.name} · {t('roadmap.subtitle')}</span>
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/app/onboarding')}>
          <Sparkles size={14} /> {t('roadmap.updatePlan')}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={TrendingUp} label={t('roadmap.currentLevel')} value={profile?.activeLanguage.level || 'A0'} sub="CEFR" />
        <StatCard icon={Award} label={t('roadmap.cefrUnits')} value={`${completedUnitCount}`} sub={t('roadmap.completed')} />
        <StatCard icon={CheckCircle2} label={t('roadmap.completedLevels')} value={<Num>{completedLevelsCount} / 6</Num>} sub={t('roadmap.allUnlocked')} />
        {/* XP is per language everywhere else (dashboard, user_languages), so the
            roadmap reads the active language's XP, not the sum of all of them. */}
        <StatCard icon={Zap} label={t('dash.totalXp')} value={(profile?.activeLanguage.xpTotal ?? 0).toLocaleString()} sub={t('dash.synced')} />
      </div>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-400">Loading CEFR curriculum...</Card>
      ) : (
        <>
          {levels.length === 0 && (
            <Card className="p-6 text-center text-sm text-slate-400">
              {isRTL
                ? 'لسه مفيش وحدات لهذه اللغة. جرّب لغة تانية من المبدّل.'
                : 'No units for this language yet. Try another language from the switcher.'}
            </Card>
          )}
          {levels.length > 0 && (
          <Card className="p-6">
            <div className="scroll-thin flex items-center justify-between overflow-x-auto pb-2">
              {levels.map((lv, i) => {
                const isSelected = lv.level === selectedLevel;
                const isDone = lv.status === 'done';
                return (
                  <div key={lv.level} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedLevel(lv.level)}
                      className="flex flex-col items-center focus:outline-none"
                    >
                      <div
                        className={`flex h-16 w-16 items-center justify-center rounded-full text-lg font-extrabold transition-all ${
                          isSelected
                            ? 'scale-105 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-white ring-4 ring-violet-500/30 shadow-lg shadow-violet-500/30'
                            : isDone
                              ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                              : 'border border-white/15 bg-white/[0.06] text-slate-200 hover:border-violet-400/60 hover:bg-violet-500/20'
                        }`}
                      >
                        {lv.level}
                      </div>
                      <div className={`mt-2 text-xs font-bold ${isSelected ? 'text-amber-300' : isDone ? 'text-emerald-400' : 'text-slate-400'}`}>
                        {isDone ? t('roadmap.done') : lv.status === 'active' ? t('roadmap.current') : t('roadmap.open')}
                      </div>
                    </button>
                    {i < levels.length - 1 && (
                      <div className={`mx-2 h-1 w-14 rounded-full lg:w-24 ${isDone ? 'bg-emerald-400/60' : 'bg-white/10'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
          )}

          {activeLevelObj && (
            <Card className="p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <CEFRBadge level={activeLevelObj.level} size="lg" />
                    <h2 dir="auto" className="text-xl font-bold text-white">{activeLevelObj.title}</h2>
                  </div>
                  <p dir="auto" className="mt-1 text-sm text-slate-400">{activeLevelObj.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => navigate('/app/reading')}>
                    <BookOpen size={14} /> {t('roadmap.stories')} (<Num>{activeLevelObj.totalStories}</Num>)
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/app/listening')}>
                    <Headphones size={14} /> {t('roadmap.podcasts')} (<Num>{activeLevelObj.totalPodcasts}</Num>)
                  </Button>
                </div>
              </div>

              <div className="mb-5 space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>{t('roadmap.cefrUnits')}</span>
                  <span className="font-bold text-white"><Num>{activeLevelObj.completedUnits}/{activeLevelObj.totalUnits}</Num></span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>{t('roadmap.stories')}</span>
                  <span className="font-bold text-white"><Num>{activeLevelObj.completedStories}/{activeLevelObj.totalStories}</Num></span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>{t('roadmap.podcasts')}</span>
                  <span className="font-bold text-white"><Num>{activeLevelObj.completedPodcasts}/{activeLevelObj.totalPodcasts}</Num></span>
                </div>
                <div className="pt-1">
                  <div className="mb-1 flex justify-between text-xs text-slate-400">
                    <span>{t('roadmap.levelProgress')}</span>
                    <span className="font-bold text-white"><Num>{activeLevelObj.progress}%</Num></span>
                  </div>
                  <ProgressBar value={activeLevelObj.progress} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {activeLevelObj.units.map((u) => {
                  const done = completedIds.has(u.id);
                  return (
                    <div
                      key={u.id}
                      className={`flex flex-col rounded-2xl border p-5 transition-all ${
                        done ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-white/10 bg-white/[0.04] hover:border-violet-400/40'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-violet-300">
                          {t('roadmap.unit')} {u.unit_number}
                        </span>
                        <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                          +<Num>{u.xp_reward}</Num> XP
                        </span>
                      </div>
                      <h3 dir="auto" className="font-bold text-white">{u.title}</h3>
                      <p dir="auto" className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        <strong className="text-violet-300">Can-Do:</strong> {u.can_do}
                      </p>
                      {/* 021 empties the grammar line on purpose: these units teach
                          vocabulary, and a label with nothing after it reads worse
                          than no line at all. The vocab theme is the title now, so
                          it is not repeated here either. */}
                      {u.grammar_focus ? (
                        <div className="mt-3 space-y-1 text-[11px] text-slate-400">
                          <div dir="auto"><strong className="text-slate-300">Grammar:</strong> {u.grammar_focus}</div>
                        </div>
                      ) : null}
                      <div className="mt-auto pt-4">
                        <Button
                          size="sm"
                          variant={done ? 'secondary' : 'primary'}
                          disabled={busyUnit === u.id}
                          onClick={() => void handleCompleteUnit(u)}
                          className="w-full"
                        >
                          {done ? (
                            <>
                              <CheckCircle2 size={14} className="text-emerald-400" /> {t('roadmap.completed')}
                            </>
                          ) : busyUnit === u.id ? (
                            '...'
                          ) : (
                            <>{t('roadmap.completeUnit')} (<Num>+{u.xp_reward} XP</Num>)</>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
