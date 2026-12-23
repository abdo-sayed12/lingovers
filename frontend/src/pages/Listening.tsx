import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Sparkles, Volume2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { bumpSkill, recalculateLanguageProgress, recordActivity } from '@/lib/learning';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { Toggle } from '@/components/ui/Toggle';
import { formatTime } from '@/lib/utils';
import type { CEFRLevel, TranscriptLine, WordDef } from '@/types';

interface PodcastItem {
  id: string;
  title: string;
  hosts: string;
  level: CEFRLevel;
  episode_number: number;
  duration_seconds: number;
  language_code: string;
  transcript: TranscriptLine[];
  words: Record<string, WordDef>;
  quiz: { question: string; options: string[]; correct: number; explanation?: string };
}

const FEMALE_NAMES = new Set(['sofia', 'maya', 'elena', 'nora', 'sara', 'sarah', 'emma', 'clara', 'julia', 'lisa', 'anna']);

function getSpeakerGender(speaker: string): 'male' | 'female' {
  const first = speaker.trim().toLowerCase().split(/\s+/)[0];
  return FEMALE_NAMES.has(first) ? 'female' : 'male';
}

function pickVoiceForSpeaker(
  voices: SpeechSynthesisVoice[],
  gender: 'male' | 'female',
  episodeIdx: number,
): { voice: SpeechSynthesisVoice | null; pitch: number; rateOffset: number } {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = enVoices.length ? enVoices : voices;

  const maleRegex = /(male|david|mark|george|daniel|ryan|guy|alex|james|christopher|andrew|richard|thomas)/i;
  const femaleRegex = /(female|zira|hazel|susan|samantha|victoria|sonia|aria|jenny|libby|emma|karen|moira)/i;

  const maleVoices = pool.filter((v) => maleRegex.test(v.name));
  const femaleVoices = pool.filter((v) => femaleRegex.test(v.name) && !maleRegex.test(v.name));

  if (gender === 'male') {
    const candidates = maleVoices.length ? maleVoices : pool;
    const voice = candidates.length ? candidates[episodeIdx % candidates.length] : null;
    // Distinct warm male pitch + slight variation per episode so episodes sound fresh
    const pitch = maleVoices.length ? 0.94 - (episodeIdx % 3) * 0.04 : 0.78 - (episodeIdx % 2) * 0.05;
    return { voice, pitch, rateOffset: -0.03 };
  }

  const candidates = femaleVoices.length ? femaleVoices : pool;
  const voice = candidates.length ? candidates[(episodeIdx + 1) % candidates.length] : null;
  // Distinct natural female pitch + slight variation per episode
  const pitch = femaleVoices.length ? 1.06 + (episodeIdx % 3) * 0.04 : 1.24 + (episodeIdx % 2) * 0.05;
  return { voice, pitch, rateOffset: 0.02 };
}

export default function Listening() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();

  const [episodes, setEpisodes] = useState<PodcastItem[]>([]);
  const [episodeIdx, setEpisodeIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [transcriptOn, setTranscriptOn] = useState(true);
  const [blurTranslation, setBlurTranslation] = useState(false);
  const [popup, setPopup] = useState<(WordDef & { word: string }) | null>(null);
  const [savedWords, setSavedWords] = useState<{ id: string; word: string }[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const pauseTimerRef = useRef<number | null>(null);

  // Load browser voices reliably (handles async Chrome voice list)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length) setVoices(list);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;

    async function load() {
      const [{ data: podcastRows }, { data: vocabRows }] = await Promise.all([
        // Only the active language: the lab used to play every language's
        // episodes in a row, whatever the learner had selected.
        supabase
          .from('podcasts')
          .select('*')
          .eq('language_code', profile!.active_language)
          .order('episode_number'),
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
  }, [profile]);

  const episode = episodes[episodeIdx];
  const transcript = episode?.transcript || [];
  const wordsMap = episode?.words || {};

  // Speak each line with its speaker's gender-matched voice & natural human pause between turns
  useEffect(() => {
    if (pauseTimerRef.current) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }

    if (!playing || !transcript.length) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
      return;
    }

    const line = transcript[currentLineIdx];
    if (!line || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    const gender = getSpeakerGender(line.speaker);
    const { voice, pitch, rateOffset } = pickVoiceForSpeaker(voices, gender, episodeIdx);

    const utter = new SpeechSynthesisUtterance(line.text);
    utter.lang = 'en-US';
    if (voice) utter.voice = voice;
    // Expressive inflection on exclamations/questions
    const expressiveBoost = line.text.includes('!') ? 0.05 : line.text.includes('?') ? 0.03 : 0;
    utter.pitch = Math.max(0.6, Math.min(1.6, pitch + expressiveBoost));
    utter.rate = Math.max(0.65, Math.min(1.8, speed + rateOffset));

    utter.onend = () => {
      // Natural human conversational breath/pause (380ms) before the next speaker replies
      pauseTimerRef.current = window.setTimeout(() => {
        setCurrentLineIdx((prev) => {
          if (prev + 1 < transcript.length) return prev + 1;
          setPlaying(false);
          return 0;
        });
      }, 380);
    };

    window.speechSynthesis.speak(utter);
  }, [playing, currentLineIdx, speed, episodeIdx, voices]);

  const progress = transcript.length ? Math.round(((currentLineIdx + (playing ? 0.5 : 0)) / transcript.length) * 100) : 0;
  const activeLine = transcript[currentLineIdx];
  const activeGender = activeLine ? getSpeakerGender(activeLine.speaker) : 'male';

  const speakSingleWord = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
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
      await recordActivity('listening_quiz', 15, episode.title, episode.language_code);
      await bumpSkill(profile.id, episode.language_code, episode.level, 'listening', 8);
      await recalculateLanguageProgress(profile.id, episode.language_code);
      await refreshProfile();
    }
  };

  if (!episode) {
    return (
      <Card className="mx-auto max-w-5xl p-8 text-center text-sm text-slate-400">
        {isRTL
          ? 'لا توجد حلقات استماع لهذه اللغة بعد.'
          : 'No listening episodes for this language yet. Try another language from the switcher.'}
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 text-sm text-slate-400">
            {isRTL ? `مختبر الاستماع / الحلقة ${episode.episode_number}` : `Listening Lab / Episode ${episode.episode_number}`}
          </div>
          <h1 className="text-2xl font-bold text-white">{episode.title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <CEFRBadge level={episode.level} />
            <span className="text-sm text-slate-400">
              {formatTime(episode.duration_seconds)} · {episode.hosts}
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
                Ep {ep.episode_number} · {ep.level}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Voice Player Card */}
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 text-white shadow-lg shadow-violet-500/35 hover:scale-105 transition-transform"
          >
            {playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <div className="flex-1">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-white">
                {activeLine && (
                  <>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        activeGender === 'male'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                          : 'bg-pink-500/20 text-pink-300 border border-pink-400/30'
                      }`}
                    >
                      {activeGender === 'male' ? '👨 Male Voice' : '👩 Female Voice'} · {activeLine.speaker}
                    </span>
                  </>
                )}
              </span>
              <span className="text-slate-400">
                Line {currentLineIdx + 1} / {transcript.length}
              </span>
            </div>
            <div className="relative mb-2 flex h-12 items-end gap-0.5">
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

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
          <span className="me-1 text-xs font-semibold text-slate-400">Speed</span>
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
            <Toggle checked={transcriptOn} onChange={setTranscriptOn} label="Transcript" />
            <Toggle checked={blurTranslation} onChange={setBlurTranslation} label="Blur key words" />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {transcriptOn && (
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-white">Interactive Transcript</h3>
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <Sparkles size={12} className="text-amber-400" /> Male & Female Voices Auto-Switch
              </span>
            </div>
            <div className="scroll-thin max-h-[420px] space-y-3 overflow-y-auto pe-2" dir="ltr">
              {transcript.map((line, i) => {
                const isCurrent = i === currentLineIdx;
                const gender = getSpeakerGender(line.speaker);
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
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" /> Speaking
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-slate-200">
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
              <h3 className="font-bold text-white">Comprehension Lab</h3>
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
                  ? `✅ Correct! ${episode.quiz.explanation || 'Progress saved.'}`
                  : '❌ Not quite. Listen again and retry!'}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold text-slate-400">
              Saved Vocabulary Deck ({savedWords.length})
            </div>
            {savedWords.length === 0 ? (
              <div className="text-xs text-slate-500">Click any underlined word in the transcript to save it.</div>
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
                <Plus size={14} /> Add to Deck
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
