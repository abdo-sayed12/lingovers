import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle2, History, Mic, Pause, Play, RotateCcw, Send, Sparkles, Volume2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { analyzeSpeaking, sendRoleplayMessage, type SpeakingAnalysis } from '@/lib/api';
import { bumpSkill, recordActivity } from '@/lib/learning';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { speak, speechLanguage } from '@/lib/tts';
import { isUsablePracticeLine } from '@/lib/text';
import { contentDirection } from '@/lib/text';
import { trackStudyTime } from '@/lib/studyTime';
import { Num } from '@/components/ui/Num';
import { formatTime } from '@/lib/utils';
import { XP } from '@/lib/xp';

const SENTENCES = [
  'I would definitely recommend visiting the historical museum in the city center.',
  'Could you please tell me how to get to the nearest train station?',
  'Working remotely allows employees to balance their personal and professional lives.',
  'Although the project faced delays, the team delivered an impressive final result.',
];

const ROLEPLAYS = [
  { id: 'Café Waiter', label: '☕ Café Waiter', scenario: 'Ordering coffee and pastry in a busy café', opener: 'Hello and welcome! What can I get started for you today?' },
  { id: 'Airport Agent', label: '✈️ Airport Agent', scenario: 'Checking in for an international flight', opener: 'Good afternoon! Where are you flying today?' },
  { id: 'Job Interview', label: '💼 Job Interview', scenario: 'Interviewing for a team lead position', opener: 'Thanks for coming in today. Could you tell me a bit about yourself?' },
  { id: 'Hotel Check-in', label: '🏨 Hotel Check-in', scenario: 'Checking into a hotel after a long trip', opener: 'Welcome to the Grand Hotel! Do you have a reservation under your name?' },
];

interface WordStatus {
  raw: string;
  clean: string;
  state: 'idle' | 'correct' | 'wrong';
}

interface SavedAttempt {
  id: string;
  target_sentence: string;
  transcript: string | null;
  score: number | null;
  feedback: string | null;
  word_results?: { word: string; ok: boolean }[] | null;
  created_at: string;
  localAudioUrl?: string;
}

function normalizeWord(w: string) {
  // Script-aware: the old [a-z0-9] filter erased every Arabic, Cyrillic, CJK
  // or accented letter, so only English ever matched the transcript.
  return w
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N}']/gu, '');
}

function speakText(text: string, languageCode: string, rate = 1) {
  void speak(text, { lang: languageCode, rate });
}

// Row-level security hides material above the plan's max level, so a chip above
// it looked like an empty library instead of a gate.
const LEVEL_RANK: Record<string, number> = { A0: 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

export default function Speaking() {
  const { profile, refreshProfile } = useAuth();
  const { t, isRTL } = useI18n();

  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [sentences, setSentences] = useState<string[]>(SENTENCES);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<SpeakingAnalysis | null>(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [history, setHistory] = useState<SavedAttempt[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Set when the browser cannot transcribe this language live, so the page can
  // say so instead of showing a sentence that never lights up.
  const [liveNote, setLiveNote] = useState<string | null>(null);

  // Roleplay state
  const [activeRole, setActiveRole] = useState(ROLEPLAYS[0]);
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    { role: 'assistant', content: ROLEPLAYS[0].opener },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef('');
  const speechRecRef = useRef<any>(null);
  // Practise lines from the chosen level. The query used to take the first
  // four rows of any level, so every level drilled the same four sentences.
  const [practiceLevel, setPracticeLevel] = useState<'all' | 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('all');
  const [maxLevel, setMaxLevel] = useState<string>('C1');

  const sentence = sentences[sentenceIdx % sentences.length] || SENTENCES[0];

  // Practise lines from this language's own dialogue library instead of the
  // built-in English sentences, so an Arabic learner practises Arabic.
  useEffect(() => {
    if (!profile) return;
    void supabase.rpc('my_max_level').then(({ data }) => {
      if (typeof data === 'string' && data) setMaxLevel(data);
    });
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;
    let query = supabase
      .from('content_items')
      .select('body')
      .eq('language_code', profile.active_language)
      .in('category', ['dialogue', 'listening'])
      .eq('is_published', true);
    if (practiceLevel !== 'all') query = query.eq('cefr_level', practiceLevel);
    query
      .limit(40)
      .then(({ data, error }) => {
        if (!mounted || error || !data) return;
        const lines = (data as { body?: { turns?: { text?: string }[] } }[])
          .flatMap((row) => row.body?.turns || [])
          .map((turn) => (turn.text || '').trim())
          // Word counts mean nothing in Japanese or Chinese: the filter asks the
          // script for its own unit, so those lines survive instead of falling
          // back to the built-in English sentences.
          .filter(isUsablePracticeLine);
        if (lines.length) {
          setSentences(lines.slice(0, 12));
          setSentenceIdx(0);
        }
      });
    return () => {
      mounted = false;
    };
  }, [profile, practiceLevel]);

  // Load saved speaking history from Supabase
  useEffect(() => {
    if (!profile) return;
    supabase
      .from('speaking_attempts')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (data) setHistory(data as SavedAttempt[]);
      });
  }, [profile]);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  // Compute live & final green/red word status
  const wordStatuses: WordStatus[] = useMemo(() => {
    const spokenSet = new Set(
      liveTranscript
        .split(/\s+/)
        .map(normalizeWord)
        .filter(Boolean),
    );
    const hasSpoken = spokenSet.size > 0;
    return sentence.split(/\s+/).map((raw) => {
      const clean = normalizeWord(raw);
      if (!hasSpoken && !checked) {
        return { raw, clean, state: 'idle' };
      }
      if (spokenSet.has(clean)) {
        return { raw, clean, state: 'correct' };
      }
      // During live speaking, mark unmatched words red once checked (or if user already spoke past them)
      return { raw, clean, state: checked || !recording ? 'wrong' : 'idle' };
    });
  }, [sentence, liveTranscript, checked, recording]);

  const wrongWords = wordStatuses.filter((w) => w.state === 'wrong');

  const toggleRecording = async () => {
    setError(null);
    if (recording) {
      mediaRecorderRef.current?.stop();
      speechRecRef.current?.stop?.();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      transcriptRef.current = '';
      setLiveTranscript('');
      setChecked(false);
      setResult(null);
      setAudioBlob(null);
      setAudioUrl(null);

      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      // The recogniser must listen in the language being practised, not en-US.
      const speech = speechLanguage(profile?.active_language || 'en');
      const noLiveNote = (label: string) =>
        setLiveNote(
          isRTL
            ? `المتصفح ده مش بيقدر يتعرف على ${label} بشكل مباشر. سجّل براحتك، وهنحلل التسجيل بمجرد ما توقف.`
            : `This browser cannot transcribe ${label} live. Record anyway - your take is analysed as soon as you stop.`,
        );
      setLiveNote(null);

      if (!SpeechRec) {
        noLiveNote(speech.label);
      } else {
        const rec = new SpeechRec();
        rec.lang = speech.tag;
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event: any) => {
          let full = '';
          for (let i = 0; i < event.results.length; i += 1) {
            full += `${event.results[i][0].transcript} `;
          }
          transcriptRef.current = full.trim();
          setLiveTranscript(full.trim());
        };
        rec.onerror = (event: any) => {
          const reason = event?.error;
          if (
            reason === 'language-not-supported' ||
            reason === 'service-not-allowed' ||
            reason === 'not-allowed'
          ) {
            noLiveNote(speech.label);
            speechRecRef.current = null;
          }
        };

        try {
          // Newer browsers can say up front that this language has no engine.
          const probe = (SpeechRec as any).available;
          if (typeof probe === 'function') {
            probe
              .call(SpeechRec, { langs: [speech.tag], processLocally: false })
              .then((status: string) => {
                if (status === 'unavailable') {
                  noLiveNote(speech.label);
                  try {
                    rec.abort?.();
                  } catch {
                    /* recogniser never started */
                  }
                  speechRecRef.current = null;
                }
              })
              .catch(() => {
                /* probing is best-effort */
              });
          }
          rec.start();
          speechRecRef.current = rec;
        } catch {
          noLiveNote(speech.label);
          speechRecRef.current = null;
        }
      }

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
      };

      mediaRecorderRef.current = mr;
      mr.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      setError(
        isRTL
          ? 'يرجى السماح بالوصول إلى الميكروفون في المتصفح لتسجيل صوتك.'
          : 'Microphone permission is required to record your voice.',
      );
    }
  };

  const handleCheckPronunciation = async () => {
    if (!audioBlob) return;
    setAnalyzing(true);
    setChecked(true);
    setError(null);
    try {
      const analysis = await analyzeSpeaking(audioBlob, sentence, transcriptRef.current || liveTranscript);
      setResult(analysis);
      setAttemptCount((c) => c + 1);

      const spokenWords = new Set(
        (analysis.transcript || liveTranscript)
          .split(/\s+/)
          .map(normalizeWord)
          .filter(Boolean),
      );
      const wordResults = sentence.split(/\s+/).map((raw) => ({
        word: raw,
        ok: spokenWords.has(normalizeWord(raw)),
      }));

      if (profile) {
        const { data: inserted } = await supabase
          .from('speaking_attempts')
          .insert({
            user_id: profile.id,
            target_sentence: sentence,
            transcript: analysis.transcript || liveTranscript,
            score: analysis.score,
            feedback: analysis.feedback,
            word_results: wordResults,
          })
          .select('*')
          .single();

        if (inserted) {
          setHistory((prev) => [{ ...(inserted as SavedAttempt), localAudioUrl: audioUrl || undefined }, ...prev]);
        }
        await recordActivity('speaking_practice', XP.speakingPractice, 'Pronunciation check', profile.active_language);
        await bumpSkill(profile.id, profile.active_language, profile.activeLanguage.level, 'speaking', 5);
        await refreshProfile();
      }
    } catch (err: any) {
      setError(err?.message || 'Could not evaluate recording.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRetry = () => {
    setLiveTranscript('');
    setAudioBlob(null);
    setAudioUrl(null);
    setChecked(false);
    setResult(null);
    setSeconds(0);
  };

  const handleSelectRole = (role: (typeof ROLEPLAYS)[number]) => {
    setActiveRole(role);
    setChatHistory([{ role: 'assistant', content: role.opener }]);
  };

  useEffect(() => {
    if (!profile) return;
    return trackStudyTime({
      userId: profile.id,
      languageCode: profile.active_language,
      contentType: 'speaking',
      contentId: 'session',
    });
  }, [profile]);

  const handleSendRoleplay = async () => {
    const msg = chatInput.trim();
    if (!msg || chatBusy) return;
    const nextHistory = [...chatHistory, { role: 'user' as const, content: msg }];
    setChatHistory(nextHistory);
    setChatInput('');
    setChatBusy(true);
    try {
      const res = await sendRoleplayMessage({
        character: activeRole.id,
        scenario: activeRole.scenario,
        history: chatHistory,
        userMessage: msg,
      });
      setChatHistory([...nextHistory, { role: 'assistant', content: res.reply }]);
      speakText(res.reply, profile?.active_language || 'en', 1.0);
    } catch (err: any) {
      // The plan gate answers in English; a learner in an Arabic chat bubble
      // should read a sentence, not a raw parenthetical.
      const raw = String(err?.message || '');
      const blocked = /requires the .*plan|monthly ai limit|\b403\b/i.test(raw);
      const content = blocked
        ? isRTL
          ? 'محادثة الـ Roleplay الذكية دي ضمن باقة Fluent. تقدر ترقّي من صفحة الباقات ونكمل الحوار فوراً.'
          : 'AI roleplay is part of the Fluent plan. Upgrade from the pricing page to keep this conversation going.'
        : isRTL
          ? 'حصلت مشكلة في الاتصال. جرّب تبعت رسالتك تاني.'
          : 'Something went wrong sending that. Please try again.';
      setChatHistory([...nextHistory, { role: 'assistant', content }]);
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 text-sm text-slate-400">
            {isRTL ? 'استوديو التحدث · تلوين فوري للكلمات وسجل محفوظ' : 'Speaking Studio · Live Word Feedback & Saved History'}
          </div>
          <h1 className="text-2xl font-bold text-white">
            {isRTL ? 'مدرب النطق والمحادثة الذكي' : 'Pronunciation & Conversation Coach'}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <CEFRBadge level={profile?.activeLanguage.level || 'B1'} />
            <span className="text-xs font-semibold text-emerald-400">
              <CheckCircle2 size={12} className="me-1 inline" />
              {isRTL ? <>المحاولة <Num>#{attemptCount + 1}</Num></> : <>Attempt <Num>#{attemptCount + 1}</Num></>}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all','A0','A1','A2','B1','B2','C1'] as const).map((l) => (
          <button key={l}
            disabled={l !== 'all' && LEVEL_RANK[l] > LEVEL_RANK[maxLevel]}
            title={l !== 'all' && LEVEL_RANK[l] > LEVEL_RANK[maxLevel] ? (isRTL ? `باقتك تغطي حتى ${maxLevel}` : `Your plan covers up to ${maxLevel}`) : undefined}
            onClick={() => setPracticeLevel(l)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${l !== 'all' && LEVEL_RANK[l] > LEVEL_RANK[maxLevel] ? 'cursor-not-allowed border border-white/5 bg-white/[0.02] text-slate-600' : practiceLevel === l ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white' : 'border border-white/10 bg-white/[0.04] text-slate-300'}`}>
            {l === 'all' ? (isRTL ? 'كل المستويات' : 'All levels') : l}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}

      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-violet-300">
            {isRTL ? `الجملة ${sentenceIdx + 1} من ${sentences.length}` : `Sentence ${sentenceIdx + 1} of ${sentences.length}`}
          </div>
          {/* Two columns on a phone, one row from sm up: the three actions can
              never spill past the 390px and 360px edges. */}
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <Button
              size="sm"
              variant="secondary"
              className="px-2 text-center leading-snug"
              onClick={() => speakText(sentence, profile?.active_language || 'en', 1.0)}
            >
              <Volume2 size={14} /> {t('speaking.listenCorrect')} <Num>(1.0x)</Num>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="px-2 text-center leading-snug"
              onClick={() => speakText(sentence, profile?.active_language || 'en', 0.82)}
            >
              <Play size={14} /> {isRTL ? <>بطيء <Num>(0.7x)</Num></> : <>Slow <Num>(0.7x)</Num></>}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="col-span-2 px-2 text-center leading-snug sm:col-span-1"
              onClick={() => {
                setSentenceIdx((i) => (i + 1) % sentences.length);
                handleRetry();
                setAttemptCount(0);
              }}
            >
              {isRTL ? 'الجملة التالية' : 'Next'} <ArrowRight size={13} />
            </Button>
          </div>
        </div>

        <div className="mb-5">
          <ProgressBar value={((sentenceIdx + 1) / sentences.length) * 100} color="bg-gradient-to-r from-violet-500 to-fuchsia-500" />
        </div>

        {/* Live Word-by-Word Color Highlighting (Green = Correct, Red = Wrong, Click any word to hear it!) */}
        <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5" dir={contentDirection(profile?.active_language)}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>{isRTL ? 'اضغط على أي كلمة لسماع نطقها الصحيح:' : 'Click any word to hear its exact pronunciation:'}</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> {isRTL ? 'نطق صحيح' : 'Correct'}
              </span>
              <span className="flex items-center gap-1 text-rose-400">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> {isRTL ? 'يحتاج تصحيح' : 'Needs Practice'}
              </span>
            </div>
          </div>

          {liveNote && (
            <div className="mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
              {liveNote}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {wordStatuses.map((w, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => speakText(w.raw, profile?.active_language || 'en', 0.85)}
                title={isRTL ? 'اضغط لسماع النطق' : 'Click to hear pronunciation'}
                className={`rounded-xl border-2 px-3.5 py-2 text-lg font-bold transition-all hover:scale-105 ${
                  w.state === 'correct'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                    : w.state === 'wrong'
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.25)]'
                      : 'border-white/10 bg-white/[0.05] text-white hover:border-violet-400/60'
                }`}
              >
                {w.raw}
              </button>
            ))}
          </div>

          {liveTranscript && (
            <div className="mt-4 rounded-xl bg-black/30 px-3.5 py-2 text-xs text-slate-300">
              <strong className="text-violet-300">{isRTL ? 'اللي اتسمع منك:' : 'Heard:'}</strong> "{liveTranscript}"
            </div>
          )}
        </div>

        {/* Mic Record + Check Pronunciation + Try Again controls */}
        <div className="flex flex-col items-center py-3">
          {recording && (
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-xs font-bold text-rose-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" /> {isRTL ? 'جارٍ التسجيل...' : 'Recording...'} {formatTime(seconds)}
            </div>
          )}

          <button
            onClick={() => void toggleRecording()}
            disabled={analyzing}
            className={`flex h-24 w-24 items-center justify-center rounded-full text-white shadow-2xl transition-all hover:scale-105 ${
              recording
                ? 'bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/40'
                : 'bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 shadow-violet-500/40'
            }`}
          >
            {recording ? <Pause size={36} /> : <Mic size={36} />}
          </button>

          <div className="mt-2.5 text-xs text-slate-400">
            {recording
              ? isRTL ? 'تحدث الآن ثم اضغط لإيقاف التسجيل' : 'Speak clearly, then click to stop'
              : isRTL ? 'اضغط على المايك واقرأ الجملة بصوتك' : 'Tap the mic and read the sentence aloud'}
          </div>

          {audioUrl && !recording && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <audio controls src={audioUrl} className="h-10 rounded-xl" />
              <Button onClick={() => void handleCheckPronunciation()} disabled={analyzing}>
                <Sparkles size={15} /> {analyzing ? '...' : t('speaking.checkPronunciation')}
              </Button>
              <Button variant="secondary" onClick={handleRetry}>
                <RotateCcw size={15} /> {t('speaking.tryAgain')}
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Evaluation Result + Wrong Words Helper */}
      {result && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-5">
            <h3 className="mb-4 font-bold text-white">{isRTL ? 'نتيجة التحقق من النطق' : 'Pronunciation Verification'}</h3>
            <div className="flex items-center gap-6">
              <ProgressRing value={result.score} size={110} stroke={10} />
              <div className="flex-1 space-y-2 text-sm text-slate-300">
                <p>{result.feedback}</p>
                {wrongWords.length > 0 && (
                  <div className="pt-1">
                    <div className="mb-1.5 text-xs font-bold text-rose-300">
                      {isRTL ? 'اضغط على الكلمات الحمراء لسماع النطق الصح وحاول تاني:' : 'Tap missed words to hear them, then retry:'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {wrongWords.map((w, i) => (
                        <button
                          key={i}
                          onClick={() => speakText(w.raw, profile?.active_language || 'en', 0.8)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 text-xs font-bold text-rose-200 hover:bg-rose-500/30"
                        >
                          <Volume2 size={11} /> {w.raw}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Sparkles size={18} className="text-amber-400" />
                <h3 className="font-bold text-white">{isRTL ? 'تدريب سريع قبل المحاولة الثانية' : 'Quick Coaching Tip (+15 XP)'}</h3>
              </div>
              <div className="space-y-2 text-sm text-slate-300">
                {result.focus && <div className="rounded-xl bg-amber-500/10 p-3 text-amber-200">💡 {result.focus}</div>}
                {result.great && <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-200">✓ {result.great}</div>}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="secondary" className="flex-1" onClick={() => speakText(sentence, profile?.active_language || 'en', 0.85)}>
                <Volume2 size={14} /> {t('speaking.listenCorrect')}
              </Button>
              <Button size="sm" className="flex-1" onClick={handleRetry}>
                <RotateCcw size={14} /> {t('speaking.tryAgain')}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Saved Speaking History */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History size={18} className="text-violet-400" />
            <h3 className="font-bold text-white">
              {t('speaking.history')} (<Num>{history.length}</Num>)
            </h3>
          </div>
          <span className="text-xs text-slate-400">{isRTL ? 'محفوظ تلقائيًا في حسابك' : 'Auto-saved to your account'}</span>
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-400">
            {isRTL ? 'لسه مفيش محاولات محفوظة. سجل أول جملة واضغط "تحقق من النطق"!' : 'No attempts saved yet. Record a sentence and click Check Pronunciation!'}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {history.map((item) => (
              <div key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs font-bold text-violet-200">
                    {isRTL ? 'النتيجة' : 'Score'}: <span dir="ltr">{item.score ?? 0}%</span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    <Num>{new Date(item.created_at).toLocaleDateString()}</Num>
                  </span>
                </div>
                <div className="mb-2 flex flex-wrap gap-1" dir="auto">
                  {Array.isArray(item.word_results) && item.word_results.length > 0 ? (
                    item.word_results.map((wr, idx) => (
                      <span
                        key={idx}
                        className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                          wr.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {wr.word}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm font-medium text-slate-200">{item.target_sentence}</span>
                  )}
                </div>
                {item.transcript && (
                  <p className="mb-3 text-xs italic text-slate-400">{isRTL ? 'اللي قلته:' : 'You said:'} "{item.transcript}"</p>
                )}
                {item.localAudioUrl && <audio controls src={item.localAudioUrl} className="mb-3 h-8 w-full" />}
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => speakText(item.target_sentence, profile?.active_language || 'en', 0.9)}>
                    <Volume2 size={13} /> {t('speaking.listenCorrect')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Interactive AI Roleplay */}
      <Card className="p-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Sparkles size={18} className="text-amber-400" />
          <h3 className="font-bold text-white">{isRTL ? 'محادثة Roleplay ذكية' : 'Interactive AI Roleplay'}</h3>
          <div className="ms-auto flex flex-wrap gap-2">
            {ROLEPLAYS.map((r) => (
              <button
                key={r.id}
                onClick={() => handleSelectRole(r)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  activeRole.id === r.id
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="scroll-thin mb-3 max-h-60 space-y-2 overflow-y-auto rounded-2xl border border-white/10 bg-black/35 p-4">
          {chatHistory.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white'
                    : 'border border-white/10 bg-white/10 text-slate-100'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleSendRoleplay()}
            placeholder={isRTL ? `رد على ${activeRole.id}...` : `Reply to ${activeRole.id}...`}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
          />
          <Button onClick={() => void handleSendRoleplay()} disabled={chatBusy}>
            <Send size={15} /> {chatBusy ? '...' : isRTL ? 'إرسال' : 'Send'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
