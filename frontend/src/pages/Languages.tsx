import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Check, Clock, Globe, Layers, LayoutGrid, Plus, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { flagUrl, useI18n } from '@/context/I18nContext';
import { getCertificatePolicy } from '@/lib/certificates';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { CoverflowCarousel } from '@/components/ui/CoverflowCarousel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Num } from '@/components/ui/Num';
import type { CEFRLevel } from '@/types';

interface LanguageRow {
  code: string;
  name: string;
  flag: string;
  level: CEFRLevel;
  progress: number;
  minutesStudied: number;
  xpTotal: number;
  streakDays: number;
  lessonsCompleted: number;
  enrolled: boolean;
  isCurrent: boolean;
  storyCount: number;
}

export default function Languages() {
  const { profile, switchLanguage } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'enrolled' | 'available'>('all');
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [rows, setRows] = useState<LanguageRow[]>([]);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  // The earning rule is read from the server; this screen never assumes a number.
  const [certificateThreshold, setCertificateThreshold] = useState<number | null>(null);

  useEffect(() => {
    getCertificatePolicy()
      .then((policy) => setCertificateThreshold(policy.threshold))
      .catch(() => setCertificateThreshold(null));
  }, []);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const [{ data: langs }, { data: userLangs }, { data: stories }] = await Promise.all([
        supabase.from('languages').select('*').order('name'),
        supabase.from('user_languages').select('*').eq('user_id', profile!.id),
        supabase.from('stories').select('language_code'),
      ]);

      if (!mounted) return;
      const ulMap = new Map((userLangs || []).map((u: any) => [u.language_code, u]));
      const storyCounts = new Map<string, number>();
      for (const s of stories || []) {
        storyCounts.set(s.language_code, (storyCounts.get(s.language_code) || 0) + 1);
      }

      const mapped: LanguageRow[] = (langs || []).map((l: any) => {
        const ul = ulMap.get(l.code);
        return {
          code: l.code,
          name: l.name,
          flag: l.flag,
          level: (ul?.level || 'A0') as CEFRLevel,
          progress: ul?.progress || 0,
          minutesStudied: ul?.minutes_studied || 0,
          xpTotal: Number(ul?.xp_total) || 0,
          streakDays: Number(ul?.streak_days) || 0,
          lessonsCompleted: Number(ul?.lessons_completed) || 0,
          enrolled: Boolean(ul),
          isCurrent: profile!.active_language === l.code,
          storyCount: storyCounts.get(l.code) || 0,
        };
      });

      mapped.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || Number(b.enrolled) - Number(a.enrolled));
      setRows(mapped);
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [profile]);

  const handleSelectOrEnroll = async (code: string) => {
    setBusyCode(code);
    try {
      await switchLanguage(code);
      navigate('/app');
    } finally {
      setBusyCode(null);
    }
  };

  const filtered = rows.filter(
    (l) => filter === 'all' || (filter === 'enrolled' && l.enrolled) || (filter === 'available' && !l.enrolled),
  );
  const enrolledCount = rows.filter((r) => r.enrolled).length;
  const totalMinutes = rows.reduce((s, r) => s + r.minutesStudied, 0);
  const avgProgress = enrolledCount
    ? Math.round(rows.filter((r) => r.enrolled).reduce((s, r) => s + r.progress, 0) / enrolledCount)
    : 0;

  const renderLangCard = (l: LanguageRow) => (
    <Card className={`group flex h-full flex-col overflow-hidden border border-white/15 p-0 ${l.isCurrent ? 'ring-2 ring-violet-500' : ''}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#120f24]">
        <img
          src={`/flags/${l.code}.webp`}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = flagUrl(l.code);
          }}
          alt={`${l.name} realistic flag`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#120f24] via-[#120f24]/45 to-transparent" />
        <div className="absolute end-3 top-3">
          <CEFRBadge level={l.level} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-lg font-extrabold text-white">{l.name}</div>
          <span className="text-xs font-bold uppercase text-violet-300">{l.code}</span>
        </div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
          <span>{isRTL ? 'التقدم' : 'Progress'}</span>
          <span className="font-bold text-white"><Num>{l.progress}%</Num></span>
        </div>
        <ProgressBar value={l.progress} />
        <div className="mt-3 space-y-0.5 text-xs text-slate-300">
          <div><Num>{l.storyCount}</Num> {t('roadmap.stories')}</div>
          <div><Num>{l.xpTotal.toLocaleString()} XP</Num> · <Num>{l.streakDays}</Num> {isRTL ? 'يوم' : l.streakDays === 1 ? 'day' : 'days'}</div>
          <div><Num>{Math.round(l.minutesStudied)}</Num> {isRTL ? 'دقيقة' : 'min'}</div>
        </div>
        {l.enrolled && certificateThreshold !== null && l.progress >= certificateThreshold && (
          <Button size="sm" variant="secondary" className="mt-3 w-full text-amber-300" onClick={() => navigate(`/app/certificate/${l.code}`)}>
            <Award size={14} /> {isRTL ? 'الشهادة' : 'Certificate'}
          </Button>
        )}
        <Button
          size="sm"
          variant={l.isCurrent ? 'accent' : l.enrolled ? 'primary' : 'secondary'}
          disabled={busyCode === l.code}
          onClick={() => void handleSelectOrEnroll(l.code)}
          className="mt-4 w-full"
        >
          {busyCode === l.code ? (
            '...'
          ) : l.isCurrent ? (
            <>
              <Check size={14} /> {isRTL ? 'اللغة النشطة' : 'Active'}
            </>
          ) : l.enrolled ? (
            isRTL ? 'تبديل ومتابعة' : 'Switch & Continue'
          ) : (
            <>
              <Plus size={14} /> {isRTL ? 'ابدأ التعلم' : 'Start Learning'}
            </>
          )}
        </Button>
      </div>
    </Card>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white">{t('nav.languages')}</h1>
          <p className="mt-1 text-slate-400">
            {isRTL ? 'بدّل أو أضف أي لغة من الـ 12 لغة — محفوظة في حسابك.' : 'Switch or enroll in any of our 12 languages — synced to your account.'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => setViewMode('carousel')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              viewMode === 'carousel' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers size={14} /> {isRTL ? 'عرض ثلاثي الأبعاد' : '3D Coverflow'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              viewMode === 'grid' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid size={14} /> {isRTL ? 'شبكة' : 'Grid'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="glass-panel flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-slate-200">
          <Globe size={14} className="text-violet-400" /> <Num><strong>{enrolledCount}</strong> / {rows.length}</Num>
        </div>
        <div className="glass-panel flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-slate-200">
          <Clock size={14} className="text-violet-400" /> <Num><strong>{Math.round(totalMinutes / 60)}h {totalMinutes % 60}m</strong></Num>
        </div>
        <div className="glass-panel flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm text-slate-200">
          <TrendingUp size={14} className="text-violet-400" /> <Num><strong>{avgProgress}%</strong></Num>
        </div>
        <div className="ms-auto flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {([['all', isRTL ? 'الكل' : 'All'], ['enrolled', isRTL ? 'لغاتي' : 'My Languages'], ['available', isRTL ? 'استكشف' : 'Discover']] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filter === k ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'carousel' ? (
        <CoverflowCarousel
          items={filtered}
          keyExtractor={(l) => l.code}
          slideWidth={290}
          showPagination
          showNavigation
          loop
          renderItem={(l) => renderLangCard(l)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((l) => (
            <div key={l.code}>{renderLangCard(l)}</div>
          ))}
        </div>
      )}
    </div>
  );
}
