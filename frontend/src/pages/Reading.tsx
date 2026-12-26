import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked, BookOpen, CheckCircle2, Headphones, Layers, LayoutGrid } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { flagUrl, useI18n } from '@/context/I18nContext';
import { buildStoryCoverMap, getStoryCoverUrl } from '@/lib/storyCovers';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { CoverflowCarousel } from '@/components/ui/CoverflowCarousel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Num } from '@/components/ui/Num';
import type { CEFRLevel } from '@/types';

const LEVELS: ('all' | CEFRLevel)[] = ['all', 'A0', 'A1', 'A2', 'B1', 'B2', 'C1'];
const RANK: Record<string, number> = { A0: 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

interface StoryCard {
  id: string;
  slug: string;
  title: string;
  author: string;
  level: CEFRLevel;
  genre: string;
  audio_minutes: number;
  audio_url?: string | null;
  word_count: number;
  chapters_count: number;
  progress: number;
  completed: boolean;
}

export default function Reading() {
  const { profile } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const [levelFilter, setLevelFilter] = useState<'all' | CEFRLevel>('all');
  const [viewMode, setViewMode] = useState<'carousel' | 'grid'>('carousel');
  const [stories, setStories] = useState<StoryCard[]>([]);
  const [loading, setLoading] = useState(true);
  // Row-level security only returns stories at or below the plan's max level,
  // so a chip above it looked like an empty shelf. Ask what the plan covers and
  // say so instead of pretending there is nothing there.
  const [maxLevel, setMaxLevel] = useState<string>('C1');

  useEffect(() => {
    if (!profile) return;
    void supabase.rpc('my_max_level').then(({ data }) => {
      if (typeof data === 'string' && data) setMaxLevel(data);
    });
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const [{ data: storyRows }, { data: progressRows }] = await Promise.all([
        (levelFilter === 'all'
          ? supabase.from('stories').select('id, slug, title, author, level, genre, audio_minutes, audio_url, word_count, chapters_count').eq('language_code', profile!.active_language)
          : supabase.from('stories').select('id, slug, title, author, level, genre, audio_minutes, audio_url, word_count, chapters_count').eq('language_code', profile!.active_language).eq('level', levelFilter)
        ).order('created_at').range(0, 199),
        supabase.from('user_progress').select('content_id, progress_pct, status').eq('user_id', profile!.id).eq('content_type', 'story'),
      ]);

      if (!mounted) return;
      const progMap = new Map((progressRows || []).map((p: any) => [p.content_id, p]));
      const mapped: StoryCard[] = (storyRows || []).map((s: any) => {
        const p = progMap.get(s.id);
        return {
          id: s.id,
          slug: s.slug || '',
          title: s.title,
          author: s.author,
          level: s.level as CEFRLevel,
          genre: s.genre,
          audio_minutes: s.audio_minutes || 5,
          audio_url: s.audio_url || null,
          word_count: s.word_count || 0,
          chapters_count: s.chapters_count || 1,
          progress: p?.progress_pct || 0,
          completed: p?.status === 'completed',
        };
      });
      setStories(mapped);
      setLoading(false);
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [profile, levelFilter]);

  const filtered = stories.filter((s) => levelFilter === 'all' || s.level === levelFilter);
  const coverMap = useMemo(() => buildStoryCoverMap(filtered), [filtered]);

  const renderStoryCard = (s: StoryCard, idx: number) => (
    <Card className="group flex h-full flex-col overflow-hidden border border-white/15 p-0 transition-all hover:border-violet-400/60">
      {/* Full-bleed edge-to-edge photorealistic story photograph */}
      <div className="relative h-48 w-full overflow-hidden">
        <img
          src={coverMap.get(s.id) || getStoryCoverUrl(s.slug, idx, s.title, s.genre)}
          alt={s.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#120f24] via-[#120f24]/45 to-transparent" />
        <div className="absolute start-3 top-3 flex items-center gap-1.5">
          <CEFRBadge level={s.level} />
          <span className="rounded-full border border-white/20 bg-black/55 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
            {s.genre}
          </span>
          {s.audio_url && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-md">
              <Headphones size={10} /> Audio
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 dir="auto" className="text-base font-extrabold leading-tight text-white">{s.title}</h3>
        <p dir="auto" className="mt-0.5 text-xs text-slate-400">{s.author}</p>
        <div className="mt-3 space-y-1 text-xs text-slate-400">
          <div className="flex items-center gap-1.5"><Headphones size={12} className="text-violet-400" /> <Num>{s.audio_minutes} min</Num></div>
          <div className="flex items-center gap-1.5"><BookMarked size={12} className="text-fuchsia-400" /> <Num>{s.word_count} words</Num></div>
          <div className="flex items-center gap-1.5"><BookOpen size={12} className="text-amber-400" /> <Num>{s.chapters_count} chapters</Num></div>
        </div>
        {s.progress > 0 && !s.completed && (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-slate-400">
              <span>{isRTL ? 'التقدم' : 'Progress'}</span>
              <span className="font-bold text-white"><Num>{s.progress}%</Num></span>
            </div>
            <ProgressBar value={s.progress} />
          </div>
        )}
        <div className="mt-auto pt-4">
          {s.completed ? (
            <Button size="sm" variant="secondary" className="w-full text-emerald-300" onClick={() => navigate(`/app/reading/${s.id}`)}>
              <CheckCircle2 size={15} /> {t('roadmap.completed')}
            </Button>
          ) : (
            <Button size="sm" className="w-full" onClick={() => navigate(`/app/reading/${s.id}`)}>
              {s.progress > 0 ? t('dash.continueReading') : t('dash.readStory')}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-white">{t('nav.reading')}</h1>
          <p className="mt-1 flex items-center gap-2 text-slate-400">
            <img src={flagUrl(profile?.activeLanguage.code || 'en')} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
            <span>
              {profile?.activeLanguage.name} · {isRTL ? 'حرّك بعجلة الماوس أو اسحب الكروت' : 'Scroll with mousewheel or drag cards in 3D'}
            </span>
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
            <Layers size={14} /> 3D Coverflow
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              viewMode === 'grid' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid size={14} /> Grid
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {LEVELS.map((l) => (
          <button
            key={l}
            disabled={l !== 'all' && RANK[l] > RANK[maxLevel]}
            title={l !== 'all' && RANK[l] > RANK[maxLevel] ? (isRTL ? `باقتك تغطي حتى ${maxLevel}` : `Your plan covers up to ${maxLevel}`) : undefined}
            onClick={() => setLevelFilter(l)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${l !== 'all' && RANK[l] > RANK[maxLevel] ? 'cursor-not-allowed border border-white/5 bg-white/[0.02] text-slate-600' : ''} ${
              levelFilter === l
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/25'
                : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:border-violet-400/50 hover:text-white'
            }`}
          >
            {l === 'all' ? (isRTL ? 'كل المستويات' : 'All Levels') : l}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 animate-pulse">
          {[0, 1, 2, 3].map((n) => (
            <Card key={n} className="overflow-hidden p-0">
              <div className="h-48 w-full bg-white/10" />
              <div className="space-y-2.5 p-4">
                <div className="h-5 w-3/4 rounded bg-white/10" />
                <div className="h-3 w-1/2 rounded bg-white/10" />
                <div className="h-9 w-full rounded-xl bg-white/10 mt-4" />
              </div>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-400">
          {levelFilter !== 'all' && RANK[levelFilter] > RANK[maxLevel]
            ? (isRTL
                ? `باقتك تغطي المستويات حتى ${maxLevel}. المستوى ${levelFilter} يحتاج ترقية.`
                : `Your plan covers levels up to ${maxLevel}. Level ${levelFilter} needs an upgrade.`)
            : (isRTL ? 'لا توجد قصص لهذا المستوى حالياً. جرب "كل المستويات".' : 'No stories found for this level yet. Try "All Levels".')}
        </Card>
      ) : viewMode === 'carousel' ? (
        <CoverflowCarousel
          items={filtered}
          keyExtractor={(s) => s.id}
          slideWidth={315}
          showPagination
          showNavigation
          loop
          renderItem={(s, idx) => renderStoryCard(s, idx)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {filtered.map((s, idx) => (
            <div key={s.id}>{renderStoryCard(s, idx)}</div>
          ))}
        </div>
      )}
    </div>
  );
}
