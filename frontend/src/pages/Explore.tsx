import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Headphones, Pause, Play, Search, Volume2, X } from 'lucide-react';
import { BRAND_NAME, CEFR_LEVELS, LANGUAGES_COUNT } from '@/config/constants';
import { flagUrl, UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { buildStoryCoverMap, getStoryCoverUrl } from '@/lib/storyCovers';
import { supabase } from '@/lib/supabase';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';
import type { CEFRLevel } from '@/types';

interface PublicStory {
  id: string;
  slug: string;
  title: string;
  author: string;
  language_code: string;
  level: CEFRLevel;
  genre: string;
  word_count: number;
  audio_url?: string | null;
  chapters?: { number: number; title: string; content: string }[];
}

export default function Explore() {
  const { isRTL } = useI18n();
  const [lang, setLang] = useState('en');
  const [level, setLevel] = useState<'all' | CEFRLevel>('all');
  const [query, setQuery] = useState('');
  const [stories, setStories] = useState<PublicStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStory, setActiveStory] = useState<PublicStory | null>(null);
  const [playing, setPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  usePageMeta({
    title: isRTL ? `استكشف المكتبة المجانية | ${BRAND_NAME}` : `Explore Free Library | ${BRAND_NAME}`,
    description: `Browse all ${LANGUAGES_COUNT} languages from A0 to C1 for free on ${BRAND_NAME}. Read full stories and listen to real audio with no account required.`,
    path: '/explore',
  });

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    supabase
      .from('stories')
      .select('id, slug, title, author, language_code, level, genre, word_count, audio_url, chapters')
      .eq('language_code', lang)
      .order('level')
      .order('title')
      .limit(200)
      .then(({ data }) => {
        if (!mounted) return;
        setStories((data || []) as PublicStory[]);
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [lang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((s) => {
      if (level !== 'all' && s.level !== level) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.genre.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [stories, level, query]);
  const coverMap = useMemo(() => buildStoryCoverMap(filtered), [filtered]);

  const openStory = (s: PublicStory) => {
    setActiveStory(s);
    setPlaying(false);
    setAudioTime(0);
    setAudioDuration(0);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) el.pause();
    else void el.play().catch(() => {});
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#08070f] text-slate-100">
      <header className="border-b border-white/10 bg-[#0b0818]/90 px-5 py-4 backdrop-blur-xl lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white">
            <ArrowLeft size={16} className={isRTL ? 'rotate-180' : ''} />
            {isRTL ? 'الرئيسية' : 'Home'}
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguagePopover />
            <Link to="/auth">
              <Button size="sm">{isRTL ? 'ابدأ التعلم مجاناً' : 'Start Free'}</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <BookOpen size={12} /> {isRTL ? 'محتوى مجاني بالكامل · A0 إلى C1' : '100% Free Catalogue · A0 to C1'}
            </div>
            <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
              {isRTL ? 'تصفّح القصص والصوتيات بدون تسجيل' : 'Explore Stories & Audio — No Sign-Up Required'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              {isRTL
                ? 'كل اللغات الـ 12 وكل المستويات مفتوحة مجاناً للقراءة والاستماع.'
                : `All ${LANGUAGES_COUNT} languages and every CEFR level are open to read and listen to freely.`}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isRTL ? 'ابحث في القصص...' : 'Search stories...'}
              className="w-full rounded-xl border border-white/15 bg-white/[0.05] py-2 pe-3 ps-9 text-sm text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Language Pills */}
        <div className="flex flex-wrap gap-2">
          {UI_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                lang === l.code
                  ? 'border-violet-400 bg-violet-600/30 text-white'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              <img src={flagUrl(l.country)} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
              <span>{l.nativeName}</span>
            </button>
          ))}
        </div>

        {/* CEFR Level Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...CEFR_LEVELS] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                level === lvl ? 'bg-violet-600 text-white' : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              {lvl === 'all' ? (isRTL ? `الكل (${stories.length})` : `All (${stories.length})`) : lvl}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-white/[0.05]" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s, idx) => (
              <Card
                key={s.id}
                onClick={() => openStory(s)}
                className="group flex cursor-pointer flex-col overflow-hidden p-0 transition hover:border-violet-400/50"
              >
                <div className="relative h-40 w-full overflow-hidden">
                  <img
                    src={coverMap.get(s.id) || getStoryCoverUrl(s.slug, idx, s.title, s.genre)}
                    alt={s.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#120f24] to-transparent" />
                  <div className="absolute start-3 top-3 flex items-center gap-1.5">
                    <CEFRBadge level={s.level} />
                    {s.audio_url && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-200 backdrop-blur-md">
                        <Headphones size={10} /> Audio
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="line-clamp-2 text-base font-bold text-white group-hover:text-violet-200">{s.title}</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {s.genre} · {s.word_count || 120} {isRTL ? 'كلمة' : 'words'}
                  </p>
                  <div className="mt-auto pt-3 text-xs font-semibold text-violet-300">
                    {isRTL ? 'اقرأ واستمع مجاناً ←' : 'Read & listen free →'}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Instant Public Story & Audio Reader Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveStory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-violet-400/30 bg-[#120e24] p-6 text-slate-100 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CEFRBadge level={activeStory.level} />
                  <span className="text-xs text-slate-400">{activeStory.genre}</span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-white">{activeStory.title}</h2>
                <p className="text-xs text-slate-400">{activeStory.author}</p>
              </div>
              <button
                type="button"
                aria-label="Close reader"
                onClick={() => setActiveStory(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {activeStory.audio_url && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                <audio
                  ref={audioRef}
                  src={activeStory.audio_url}
                  preload="metadata"
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                  onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={playing ? 'Pause' : 'Play'}
                    onClick={togglePlay}
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-amber-500 text-white"
                  >
                    {playing ? <Pause size={16} /> : <Play size={16} className="ms-0.5" />}
                  </button>
                  <div className="flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-200">
                        <Volume2 size={12} /> {isRTL ? 'استمع للقصة' : 'Listen to story'}
                      </span>
                      <span className="font-mono text-slate-300" dir="ltr">
                        {Math.floor(audioTime)}s / {Math.floor(audioDuration)}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={audioDuration || 100}
                      step={0.1}
                      value={audioTime}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        setAudioTime(t);
                        if (audioRef.current) audioRef.current.currentTime = t;
                      }}
                      className="h-1.5 w-full cursor-pointer accent-violet-500"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 space-y-5">
              {(activeStory.chapters || []).map((ch) => (
                <section key={ch.number}>
                  <h3 className="mb-1.5 text-sm font-bold text-violet-200">{ch.title}</h3>
                  <p className="font-serif text-base leading-relaxed text-slate-200">{ch.content}</p>
                </section>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-xs text-slate-400">
                {isRTL ? 'سجّل مجاناً لحفظ تقدمك وكسب XP والشهادة' : 'Sign up free to track XP, save words & earn certificates'}
              </span>
              <Link to="/auth">
                <Button size="sm">{isRTL ? 'إنشاء حساب مجاني' : 'Create Free Account'}</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
