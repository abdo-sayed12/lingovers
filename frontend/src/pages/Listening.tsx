import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Sparkles, Volume2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { speak, stopSpeech } from '@/lib/tts';
import { supabase } from '@/lib/supabase';
import { contentDirection } from '@/lib/text';
import { trackStudyTime } from '@/lib/studyTime';
import { bumpSkill, recalculateLanguageProgress, recordActivity } from '@/lib/learning';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { Toggle } from '@/components/ui/Toggle';
import { Num } from '@/components/ui/Num';
import { formatTime } from '@/lib/utils';
import type { CEFRLevel, TranscriptLine, WordDef } from '@/types';
import { XP } from '@/lib/xp';

interface PodcastItem {
  id: string;
  title: string;
  hosts: string;
  level: CEFRLevel;
  episode_number: number;
  duration_seconds: number;
  language_code: string;
  transcript: TranscriptLine[];
  /** A real recording, when the episode has one. Null on the TTS-only episodes. */
  audio_url?: string | null;
  words: Record<string, WordDef>;
  quiz: { question: string; options: string[]; correct: number; explanation?: string };
}

const FEMALE_NAMES = new Set(['sofia', 'maya', 'elena', 'nora', 'sara', 'sarah', 'emma', 'clara', 'julia', 'lisa', 'anna']);

function getSpeakerGender(speaker: string, gender?: 'male' | 'female'): 'male' | 'female' {
  // The transcript says who is speaking; fall back to the name only when it does not.
  if (gender === 'male' || gender === 'female') return gender;
  const first = speaker.trim().toLowerCase().split(/\s+/)[0];
  return FEMALE_NAMES.has(first) ? 'female' : 'male';
}

// The plan's max level gates what row-level security returns, so a chip above
// it produced an empty shelf that read like an empty library.
const LEVEL_RANK: Record<string, number> = { A0: 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

export default function Listening() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();

  const [episodes, setEpisodes] = useState<PodcastItem[]>([]);
  const [episodeIdx, setEpisodeIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [transcriptOn, setTranscriptOn] = useState(true);
  const [blurTranslation, setBlurTranslation] = useState(false);
  const [popup, setPopup] = useState<(WordDef & { word: string }) | null>(null);
  const [savedWords, setSavedWords] = useState<{ id: string; word: string }[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  // The lab used to list every level in one flat strip ordered by episode
  // number, so a beginner scrolled past B1 episodes to find their own.
  const [levelFilter, setLevelFilter] = useState<'all' | CEFRLevel>('all');
  const [maxLevel, setMaxLevel] = useState<string>('C1');

  const pauseTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const [{ data: podcastRows }, { data: vocabRows }] = await Promise.all([
        // Only the active language: the lab used to play every language's
        // episodes in a row, whatever the learner had selected.
        (levelFilter === 'all'
          ? supabase.from('podcasts').select('*').eq('language_code', profile!.active_language)
          : supabase.from('podcasts').select('*').eq('language_code', profile!.active_language).eq('level', levelFilter)
        ).order('episode_number'),
        supabase.from('vocabulary').select('id, word').eq('user_id', profile!.id).order('created_at', { ascending: false }),
      ]);
      if (!mounted) return;
      setEpisodes((podcastRows || []) as PodcastItem[]);
      setSavedWords((vocabRows || []) as { id: string; word: string }[]);
    }

    void load();
    return () => {
      mounted = false;
      if (pauseTimerRef.current) window.clearTimeout(pauseTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [profile, levelFilter]);

  useEffect(() => {
    if (!profile) return;
    void supabase.rpc('my_max_level').then(({ data }) => {
      if (typeof data === 'string' && data) setMaxLevel(data);
    });
  }, [profile]);

  const episode = episodes[episodeIdx];

  // Real listening time, so "minutes studied" is not permanently zero.
  useEffect(() => {
    if (!profile || !episode) return;
    return trackStudyTime({
      userId: profile.id,
      languageCode: episode.language_code,
      contentType: 'podcast',
      contentId: episode.id,
    });
  }, [profile, episode]);
  const transcript = episode?.transcript || [];
  const wordsMap = episode?.words || {};

  // Play each turn with the neural voice of the episode's own language.
  // Male and female speakers get different voices, with a natural pause
  // between turns.
  useEffect(() => {
    if (pauseTimerRef.current) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }

    // Episodes sourced from an open recording play the file itself; the neural
    // voice is only the fallback for episodes that have no audio.
    if (episode?.audio_url) {
      stopSpeech();
      return;
    }

    if (!playing || !transcript.length || !episode) {
      stopSpeech();
      return;
    }

    const line = transcript[currentLineIdx];
    if (!line) {
      setPlaying(false);
      return;
    }

    let cancelled = false;
    void speak(line.text, {
      lang: episode.language_code,
      role: getSpeakerGender(line.speaker, line.gender),
      rate: speed,
      lesson: true,
    }).then(() => {
      if (cancelled) return;
      pauseTimerRef.current = window.setTimeout(() => {
        setCurrentLineIdx((prev) => {
          if (prev + 1 < transcript.length) return prev + 1;
          setPlaying(false);
          return 0;
        });
      }, 380);
    });

    return () => {
      cancelled = true;
      stopSpeech();
    };
  }, [playing, currentLineIdx, speed, episodeIdx, episode]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      void el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
    }
  }, [playing, episodeIdx, episode?.audio_url]);

  const progress = transcript.length ? Math.round(((currentLineIdx + (playing ? 0.5 : 0)) / transcript.length) * 100) : 0;
  const activeLine = transcript[currentLineIdx];
  const activeGender = activeLine ? getSpeakerGender(activeLine.speaker, activeLine.gender) : 'male';

  const speakSingleWord = (word: string) => {
    if (!episode) return;
    void speak(word, { lang: episode.language_code, rate: 0.9 });
  };

  const addWord = async (w: string, def: WordDef) => {
    if (!profile || !episode) return;
    const clean = w.toLowerCase();
    const { data, error } = await supabase
      .from('vocabulary')
      .upsert(
        {
          user_id: profile.id,
          word: clean,
          ipa: def.ipa || '',
          meaning: def.meaning || '',
          pos: def.pos || '',
          level: def.level || episode.level,
          language_code: episode.language_code,
          source_type: 'podcast',
          source_id: episode.id,
        },
        { onConflict: 'user_id,word,language_code' },
      )
      .select('id, word')
      .single();

    if (!error && data && !savedWords.find((x) => x.word === clean)) {
      setSavedWords((prev) => [data, ...prev]);
    }
    setPopup(null);
  };

  const handleAnswer = async (index: number) => {
    if (!episode || !profile) return;
    setSelectedAnswer(index);
    setShowFeedback(true);

    const isCorrect = index === episode.quiz.correct;
    await supabase.from('user_progress').upsert(
      {
        user_id: profile.id,
        content_type: 'podcast',
        content_id: episode.id,
        status: isCorrect ? 'completed' : 'in_progress',
        progress_pct: isCorrect ? 100 : 40,
        score: isCorrect ? 100 : 0,
        time_spent_seconds: episode.duration_seconds,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,content_type,content_id' },
    );

    if (isCorrect) {
      await recordActivity('listening_quiz', XP.listeningQuiz, episode.title, episode.language_code);
      await bumpSkill(profile.id, episode.language_code, episode.level, 'listening', 8);
      await recalculateLanguageProgress(profile.id, episode.language_code);
      await refreshProfile();
    }
  };

  if (!episode) {
    return (
      <Card className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-400">
        {levelFilter !== 'all' && LEVEL_RANK[levelFilter] > LEVEL_RANK[maxLevel]
          ? (isRTL
              ? `باقتك تغطي المستويات حتى ${maxLevel}. المستوى ${levelFilter} يحتاج ترقية.`
              : `Your plan covers levels up to ${maxLevel}. Level ${levelFilter} needs an upgrade.`)
          : (isRTL
              ? 'لا توجد حلقات استماع لهذه اللغة بعد.'
              : 'No listening episodes for this language yet. Try another language from the switcher.')}
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', 'A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((l) => {
          const locked = l !== 'all' && LEVEL_RANK[l] > LEVEL_RANK[maxLevel];
          return (
            <button
              key={l}
              type="button"
              disabled={locked}
              title={locked ? (isRTL ? `باقتك تغطي حتى ${maxLevel}` : `Your plan covers up to ${maxLevel}`) : undefined}
              onClick={() => setLevelFilter(l)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                locked
                  ? 'cursor-not-allowed border border-white/5 bg-white/[0.02] text-slate-600'
                  : levelFilter === l
                    ? 'bg-violet-600 text-white'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300'
              }`}
            >
              {l === 'all' ? (isRTL ? 'كل المستويات' : 'All levels') : l}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 text-sm text-slate-400">
            {isRTL ? `مختبر الاستماع / الحلقة ${episode.episode_number}` : `Listening Lab / Episode ${episode.episode_number}`}
          </div>
          <h1 className="text-2xl font-bold text-white">{episode.title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <CEFRBadge level={episode.level} />
            <span className="text-sm text-slate-400">
              <Num>{formatTime(episode.duration_seconds)}</Num> · {episode.hosts}
            </span>
          </div>
        </div>
        {episodes.length > 1 && (
          <div className="flex gap-1.5">
            {episodes.map((ep, idx) => (
              <button
                key={ep.id}
                onClick={() => {
                  setEpisodeIdx(idx);
                  setPlaying(false);
                  setCurrentLineIdx(0);
                  setSelectedAnswer(null);
                  setShowFeedback(false);
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                  idx === episodeIdx
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/25'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Num>Ep {ep.episode_number}</Num> · {ep.level}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Voice Player Card */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 text-white shadow-lg shadow-violet-500/35 hover:scale-105 transition-transform"
          >
            {playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
              <span className="flex min-w-0 items-center gap-2 font-semibold text-white">
                {activeLine && (
                  <>
                    <span
                      className={`inline-flex max-w-full items-center gap-1 truncate rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        activeGender === 'male'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                          : 'bg-pink-500/20 text-pink-300 border border-pink-400/30'
                      }`}
                    >
                      {activeGender === 'male'
                        ? isRTL ? '🎙️ صوت رجالي' : '👨 Male Voice'
                        : isRTL ? '🎙️ صوت نسائي' : '👩 Female Voice'}{' '}
                      · {activeLine.speaker}
                    </span>
                  </>
                )}
              </span>
              <span className="shrink-0 text-slate-400">
                {isRTL ? 'السطر' : 'Line'} <span dir="ltr">{currentLineIdx + 1} / {transcript.length}</span>
              </span>
            </div>
            <div className="relative mb-2 flex h-12 items-end gap-0.5 overflow-hidden">
              {Array.from({ length: 72 }).map((_, i) => {
                const isPlayed = (i / 72) * 100 <= progress;
                const h = 20 + Math.sin(i * 0.5) * 15 + ((i * 37) % 30);
                return (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-colors ${
                      isPlayed
                        ? activeGender === 'male'
                          ? 'bg-sky-400'
                          : 'bg-pink-400'
                        : 'bg-white/10'
                    }`}
                    style={{ height: `${Math.max(10, h)}%` }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {episode.audio_url && (
          <audio
            ref={audioRef}
            src={episode.audio_url}
            preload="metadata"
            controls
            onEnded={() => setPlaying(false)}
            className="mt-4 w-full"
          />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <span className="me-1 text-xs font-semibold text-slate-400">{isRTL ? 'السرعة' : 'Speed'}</span>
          {[0.8, 1, 1.25, 1.5].map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                speed === s ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {s}x
            </button>
          ))}
          <div className="ms-auto flex items-center gap-3">
            <Toggle checked={transcriptOn} onChange={setTranscriptOn} label={isRTL ? 'النص' : 'Transcript'} />
            <Toggle checked={blurTranslation} onChange={setBlurTranslation} label={isRTL ? 'إخفاء الكلمات المفتاحية' : 'Blur key words'} />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {transcriptOn && (
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-white">{isRTL ? 'النص التفاعلي' : 'Interactive Transcript'}</h3>
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <Sparkles size={12} className="text-amber-400" />{' '}
                {isRTL ? 'تبديل تلقائي بين الأصوات' : 'Male & Female Voices Auto-Switch'}
              </span>
            </div>
            <div className="scroll-thin max-h-[420px] space-y-3 overflow-y-auto pe-2" dir={contentDirection(episode.language_code)}>
              {transcript.map((line, i) => {
                const isCurrent = i === currentLineIdx;
                const gender = getSpeakerGender(line.speaker, line.gender);
                return (
                  <div
                    key={i}
                    onClick={() => {
                      setCurrentLineIdx(i);
                      setPlaying(true);
                    }}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition-all ${
                      isCurrent
                        ? gender === 'male'
                          ? 'border-sky-400/50 bg-sky-500/15'
                          : 'border-pink-400/50 bg-pink-500/15'
                        : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="text-base">{gender === 'male' ? '👨' : '👩'}</span>
                      <span className={`text-xs font-bold ${gender === 'male' ? 'text-sky-300' : 'text-pink-300'}`}>
                        {line.speaker}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">{line.time}</span>
                      {isCurrent && playing && (
                        <span className="ms-auto flex items-center gap-1 text-[10px] font-bold text-amber-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" /> {isRTL ? 'يتحدث' : 'Speaking'}
                        </span>
                      )}
                    </div>
                    <p dir="auto" className="text-sm leading-relaxed text-slate-200">
                      {line.text.split(' ').map((word, wi) => {
                        const clean = word.replace(/[.,!?]/g, '').toLowerCase();
                        const def = wordsMap[clean];
                        return (
                          <span
                            key={wi}
                            onClick={(e) => {
                              if (def) {
                                e.stopPropagation();
                                setPopup({ ...def, word: clean });
                              }
                            }}
                            className={`${
                              def ? 'cursor-pointer rounded px-0.5 underline decoration-amber-400 decoration-dotted underline-offset-2 hover:bg-amber-400/20' : ''
                            } ${blurTranslation && isCurrent && def ? 'blur-[3px] hover:blur-0' : ''}`}
                          >
                            {word}{' '}
                          </span>
                        );
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-white">{isRTL ? 'مختبر الفهم' : 'Comprehension Lab'}</h3>
              <span className="rounded-lg bg-violet-500/20 px-2.5 py-1 text-xs font-bold text-violet-300">+15 XP</span>
            </div>
            <p className="mb-3 text-sm font-semibold text-slate-100">{episode.quiz.question}</p>
            <div className="space-y-2">
              {(episode.quiz.options || []).map((opt, i) => (
                <button
                  key={i}
                  onClick={() => void handleAnswer(i)}
                  className={`w-full rounded-xl border-2 p-3 text-left text-sm transition-all ${
                    showFeedback && i === episode.quiz.correct
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : showFeedback && selectedAnswer === i
                        ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                        : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-violet-400'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-white/25 text-[10px] font-bold">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{opt}</span>
                  </div>
                </button>
              ))}
            </div>
            {showFeedback && (
              <div
                className={`mt-3 rounded-xl p-3 text-sm ${
                  selectedAnswer === episode.quiz.correct ? 'bg-emerald-500/15 text-emerald-200' : 'bg-rose-500/15 text-rose-200'
                }`}
              >
                {selectedAnswer === episode.quiz.correct
                  ? isRTL
                    ? `✅ صحيح! ${episode.quiz.explanation || 'تم حفظ التقدم.'}`
                    : `✅ Correct! ${episode.quiz.explanation || 'Progress saved.'}`
                  : isRTL
                    ? '❌ مش دقيق. اسمع تاني وحاول من جديد!'
                    : '❌ Not quite. Listen again and retry!'}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold text-slate-400">
              {isRTL ? 'دفتر الكلمات المحفوظة' : 'Saved Vocabulary Deck'} (<span dir="ltr">{savedWords.length}</span>)
            </div>
            {savedWords.length === 0 ? (
              <div className="text-xs text-slate-500">
                {isRTL ? 'اضغط على أي كلمة مسطرة في النص لحفظها.' : 'Click any underlined word in the transcript to save it.'}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {savedWords.map((w) => (
                  <span key={w.id} className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200">
                    {w.word}
                  </span>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {popup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setPopup(null)}>
          <Card className="w-80 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-start justify-between">
              <div>
                <div className="text-lg font-bold text-white">{popup.word}</div>
                <div className="text-xs italic text-slate-400">
                  {popup.ipa} · {popup.pos}
                </div>
              </div>
              <button onClick={() => setPopup(null)}>
                <X size={18} className="text-slate-400" />
              </button>
            </div>
            <p className="mb-3 text-sm text-slate-300">{popup.meaning}</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => void addWord(popup.word, popup)} className="flex-1">
                <Plus size={14} /> {isRTL ? 'أضف للدفتر' : 'Add to Deck'}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => speakSingleWord(popup.word)}>
                <Volume2 size={14} />
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
