import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Bookmark, CheckCircle2, Film, Mic, Pause, Play, RefreshCw, RotateCcw, Volume2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { recordActivity } from '@/lib/learning';
import { speak, stopSpeech } from '@/lib/tts';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { CoverflowCarousel } from '@/components/ui/CoverflowCarousel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { formatTime } from '@/lib/utils';
import type { CEFRLevel } from '@/types';
import { XP } from '@/lib/xp';
import { Num } from '@/components/ui/Num';

interface ClipRow {
  id: string;
  title: string;
  scene_name: string;
  language_code: string;
  level: CEFRLevel;
  duration_seconds: number;
  subtitles: { time: string; en: string; translation: string }[];
  phrases: { phrase: string; translation: string; tag: string }[];
}

export default function MovieClips() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const [clips, setClips] = useState<ClipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clipIdx, setClipIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'watch' | 'phrases' | 'shadowing' | 'progress'>('watch');
  const [playing, setPlaying] = useState(false);
  const [loopOn, setLoopOn] = useState(false);
  const [savedPhrases, setSavedPhrases] = useState<Set<string>>(new Set());
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  const loadClips = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setLoadError(null);
    const [{ data: clipRows, error: clipErr }, { data: vocabRows }, { data: progRows }] = await Promise.all([
      supabase.from('movie_clips').select('*').order('created_at'),
      supabase.from('vocabulary').select('word').eq('user_id', profile.id),
      supabase.from('user_progress').select('content_id').eq('user_id', profile.id).eq('content_type', 'clip').eq('status', 'completed'),
    ]);
    if (clipErr) {
      setLoadError(
        isRTL
          ? 'تعذر تحميل مقاطع الأفلام حالياً. تحقق من الاتصال وحاول مرة أخرى.'
          : 'Could not load movie clips right now. Check your connection and try again.',
      );
      setLoading(false);
      return;
    }
    setClips((clipRows || []) as ClipRow[]);
    setSavedPhrases(new Set((vocabRows || []).map((v: any) => v.word.toLowerCase())));
    setCompletedIds(new Set((progRows || []).map((p: any) => p.content_id)));
    setLoading(false);
  }, [profile, isRTL]);

  useEffect(() => {
    void loadClips();
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [loadClips]);

  const clip = clips[clipIdx];
  const mainLine = clip?.subtitles?.[0];

  const playLine = (text?: string) => {
    if (!text || !clip) return;
    setPlaying(true);
    void speak(text, { lang: clip.language_code, rate: 0.95, lesson: true }).then(() => {
      if (loopOn) {
        playLine(text);
      } else {
        setPlaying(false);
      }
    });
  };

  const togglePlay = () => {
    if (playing) {
      stopSpeech();
      setPlaying(false);
    } else if (mainLine) {
      playLine(mainLine.en);
    }
  };

  const handleSavePhrase = async (p: { phrase: string; translation: string; tag: string }) => {
    if (!profile || !clip) return;
    await supabase.from('vocabulary').upsert(
      {
        user_id: profile.id,
        word: p.phrase.toLowerCase(),
        meaning: p.translation,
        pos: p.tag,
        level: clip.level,
        language_code: clip.language_code,
        source_type: 'clip',
        source_id: clip.id,
      },
      { onConflict: 'user_id,word,language_code' },
    );
    setSavedPhrases((prev) => new Set(prev).add(p.phrase.toLowerCase()));
  };

  const handleCompleteClip = async () => {
    if (!profile || !clip) return;
    await supabase.from('user_progress').upsert(
      {
        user_id: profile.id,
        content_type: 'clip',
        content_id: clip.id,
        status: 'completed',
        progress_pct: 100,
        score: 100,
      },
      { onConflict: 'user_id,content_type,content_id' },
    );
    if (!completedIds.has(clip.id)) {
      await recordActivity('clip_completed', XP.movieClip, clip.title, clip.language_code);
      setCompletedIds((prev) => new Set(prev).add(clip.id));
      await refreshProfile();
    }
  };

  if (loadError) {
    return (
      <Card className="mx-auto flex max-w-5xl flex-col items-center gap-3 border-rose-500/35 bg-rose-500/10 p-8 text-center">
        <AlertTriangle size={24} className="text-rose-300" />
        <p className="text-sm font-semibold text-rose-100">{loadError}</p>
        <Button size="sm" variant="secondary" onClick={() => void loadClips()}>
          <RefreshCw size={14} /> {isRTL ? 'إعادة المحاولة' : 'Retry'}
        </Button>
      </Card>
    );
  }

  if (loading) {
    return <Card className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-400">{isRTL ? 'جاري تحميل مقاطع الأفلام...' : 'Loading movie clips...'}</Card>;
  }

  if (!clip) {
    return <Card className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-400">{isRTL ? 'لا توجد مقاطع أفلام متاحة حالياً.' : 'No movie clips available right now.'}</Card>;
  }

  const savedInClip = clip.phrases.filter((p) => savedPhrases.has(p.phrase.toLowerCase())).length;
  const masteryPct = clip.phrases.length ? Math.round((savedInClip / clip.phrases.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 text-sm text-slate-500">Movie Clips / {clip.title}</div>
          <h1 className="text-2xl font-bold">{clip.scene_name}</h1>
          <div className="mt-2 flex items-center gap-2">
            <CEFRBadge level={clip.level} />
            <span className="text-xs text-slate-500">{formatTime(clip.duration_seconds)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {clips.map((c, i) => (
            <button
              key={c.id}
              onClick={() => {
                stopSpeech();
                setPlaying(false);
                setClipIdx(i);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                i === clipIdx ? 'bg-violet-600 text-white shadow-md shadow-violet-600/30' : 'border border-white/10 bg-white/[0.06] text-slate-200 hover:bg-white/10'
              }`}
            >
              {c.scene_name} ({c.level})
            </button>
          ))}
        </div>
      </div>

      {/* 3D Coverflow Scene Picker */}
      {clips.length > 1 && (
        <CoverflowCarousel
          items={clips}
          keyExtractor={(c) => c.id}
          slideWidth={270}
          showPagination
          showNavigation
          loop={false}
          onActiveIndexChange={(idx) => {
            stopSpeech();
            setPlaying(false);
            setClipIdx(idx);
          }}
          renderItem={(c, i) => (
            <Card
              onClick={() => {
                stopSpeech();
                setPlaying(false);
                setClipIdx(i);
              }}
              className={`cursor-pointer p-4 transition-all ${i === clipIdx ? 'ring-2 ring-violet-500' : 'opacity-80 hover:opacity-100'}`}
            >
              <div className="mb-2 flex items-center justify-between">
                <CEFRBadge level={c.level} />
                <span className="text-[11px] text-slate-400">{formatTime(c.duration_seconds)}</span>
              </div>
              <div className="font-bold text-white">{c.scene_name}</div>
              <div className="mt-0.5 text-xs text-slate-400">{c.title}</div>
            </Card>
          )}
        />
      )}

      <div className="flex gap-1 border-b border-white/10">
        {([
          ['watch', 'Watch & Practice'],
          ['phrases', 'Phrase Bank'],
          ['shadowing', 'Shadowing Drills'],
          ['progress', 'Progress'],
        ] as const).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setActiveTab(k)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
              activeTab === k ? 'border-brand-primary text-brand-primary' : 'border-transparent text-slate-500'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {activeTab === 'watch' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card className="overflow-hidden p-0">
              <div className="relative aspect-video bg-black">
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900">
                  <div className="text-center text-white/60">
                    <Film size={64} className="mx-auto mb-3 opacity-40" />
                    <p dir="auto" className="text-sm">{clip.title}</p>
                  </div>
                </div>
                {mainLine && (
                  <div className="absolute bottom-16 left-0 right-0 px-6 text-center">
                    <p className="text-lg font-semibold text-white drop-shadow-lg">{mainLine.en}</p>
                    <p className="mt-1 text-sm italic text-white/80 drop-shadow-lg">{mainLine.translation}</p>
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                  <div className="flex items-center gap-3 text-white">
                    <button onClick={togglePlay}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
                    <div className="relative h-1 flex-1 rounded bg-white/30">
                      <div className="absolute left-0 top-0 h-full rounded bg-amber-400" style={{ width: playing ? '65%' : '20%' }} />
                    </div>
                    <span className="text-xs">{formatTime(clip.duration_seconds)}</span>
                    <button
                      onClick={() => setLoopOn(!loopOn)}
                      className={`rounded px-2 py-1 text-xs font-semibold ${loopOn ? 'bg-amber-400 text-slate-900' : 'bg-white/20'}`}
                    >
                      <RotateCcw size={12} className="mr-1 inline" />
                      Loop
                    </button>
                    <Volume2 size={16} />
                  </div>
                </div>
              </div>
            </Card>
            <div className="flex justify-end">
              <Button onClick={() => void handleCompleteClip()} variant={completedIds.has(clip.id) ? 'secondary' : 'primary'}>
                <CheckCircle2 size={15} />{' '}
                {completedIds.has(clip.id) ? (
                  'Scene Mastered'
                ) : (
                  <>Mark Scene Mastered <Num>(+15 XP)</Num></>
                )}
              </Button>
            </div>
          </div>

          <Card className="p-5">
            <h3 className="mb-3 font-bold">Key Phrases (<Num>{savedInClip}/{clip.phrases.length}</Num> saved)</h3>
            <div className="space-y-2">
              {clip.phrases.map((p, i) => {
                const saved = savedPhrases.has(p.phrase.toLowerCase());
                return (
                  <div key={i} className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="flex items-start gap-2">
                      <button
                        onClick={() => playLine(p.phrase)}
                        className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary"
                      >
                        <Play size={12} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div dir="auto" className="text-sm font-semibold">{p.phrase}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{p.translation}</div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">{p.tag}</span>
                          <button
                            onClick={() => void handleSavePhrase(p)}
                            disabled={saved}
                            className="flex items-center gap-0.5 text-[10px] font-semibold text-brand-primary"
                          >
                            <Bookmark size={10} /> {saved ? 'Saved' : 'Save to Deck'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'phrases' && (
        <div className="grid gap-3 md:grid-cols-2">
          {clip.phrases.map((p, i) => {
            const saved = savedPhrases.has(p.phrase.toLowerCase());
            return (
              <Card key={i} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <div dir="auto" className="font-bold">{p.phrase}</div>
                  <div className="text-xs text-slate-500">{p.translation} · {p.tag}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => playLine(p.phrase)}><Volume2 size={14} /></Button>
                  <Button size="sm" variant={saved ? 'secondary' : 'primary'} disabled={saved} onClick={() => void handleSavePhrase(p)}>
                    {saved ? 'Saved' : 'Save'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {activeTab === 'shadowing' && (
        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Mic size={18} className="text-brand-accent" />
            <h3 className="font-bold">Shadowing Drill</h3>
          </div>
          <p className="mb-4 text-sm text-slate-600">
            Listen to the line, then repeat it immediately with matching rhythm and intonation:
          </p>
          <div className="mb-4 rounded-xl border border-white/10 bg-white/[0.06] p-4 text-lg font-bold text-white">"{mainLine?.en}"</div>
          <div className="flex gap-2">
            <Button onClick={() => playLine(mainLine?.en)}><Play size={14} /> Play Model Audio</Button>
            <Button variant="accent" onClick={() => void handleCompleteClip()}><CheckCircle2 size={14} /> Complete Drill <Num>(+15 XP)</Num></Button>
          </div>
        </Card>
      )}

      {activeTab === 'progress' && (
        <Card className="p-6 space-y-4">
          <h3 className="font-bold">Clip Mastery</h3>
          <ProgressBar value={completedIds.has(clip.id) ? 100 : masteryPct} color="bg-brand-primary" />
          <p className="text-sm text-slate-600">
            <Num>{savedInClip} of {clip.phrases.length}</Num> key phrases saved · <Num>{completedIds.size} of {clips.length}</Num> scenes mastered.
          </p>
        </Card>
      )}
    </div>
  );
}
