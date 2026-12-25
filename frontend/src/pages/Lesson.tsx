import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Lightbulb, RotateCcw, Volume2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n, type TranslationKey } from '@/context/I18nContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Num } from '@/components/ui/Num';
import { speak } from '@/lib/tts';
import {
  completeUnit,
  explain,
  firstSense,
  isCorrect,
  loadLesson,
  type Lesson as LessonData,
  type LessonExercise,
} from '@/lib/lesson';

/**
 * One unit, played as a session: every exercise the unit ships, in order,
 * one at a time, with feedback after each answer and a summary at the end.
 * The session's last step is what completes the unit and awards the XP, so
 * there is no way to finish a unit without answering its exercises.
 */

const INSTRUCTION_KEYS: Record<string, TranslationKey> = {
  choose_meaning: 'lesson.instrChooseMeaning',
  choose_word: 'lesson.instrChooseWord',
  fill_blank: 'lesson.instrFillBlank',
  type_what_you_hear: 'lesson.instrListen',
  build_sentence: 'lesson.instrBuild',
};

/** The blank the curriculum pipeline leaves inside a gapped sentence. */
const BLANK = /[＿_]{2,}/;

/** A session completes the unit only at this accuracy. Below it, it is practice. */
const PASS_MARK = 70;

export default function Lesson() {
  const { unitId } = useParams<{ unitId: string }>();
  const { profile, refreshProfile } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'empty'>('loading');
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'answer' | 'feedback' | 'summary'>('answer');
  const [typed, setTyped] = useState('');
  /** Indices into the exercise's word bank, in the order the learner tapped them. */
  const [picked, setPicked] = useState<number[]>([]);
  const [wasRight, setWasRight] = useState(false);
  const [right, setRight] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const savedRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let live = true;
    if (!unitId) return;
    setStatus('loading');
    loadLesson(unitId, profile?.id)
      .then((data) => {
        if (!live) return;
        setLesson(data);
        setStatus(data.exercises.length ? 'ready' : 'empty');
      })
      .catch(() => live && setStatus('error'));
    return () => {
      live = false;
    };
  }, [unitId, profile?.id]);

  const exercises = lesson?.exercises || [];
  const unit = lesson?.unit;
  const current: LessonExercise | undefined = exercises[index];
  const contentDir = unit && ['ar', 'he', 'fa', 'ur'].includes(unit.language_code) ? 'rtl' : 'ltr';

  const resetAnswer = () => {
    setTyped('');
    setPicked([]);
    setWasRight(false);
    setPhase('answer');
  };

  // The listening exercises ship a licensed Tatoeba recording; when a sentence
  // has no recording the app speaks it with its own voice instead.
  const speakFallback = useCallback(() => {
    if (!current || !unit) return;
    const text = String(current.payload?.audio_text || current.answer || '');
    if (text) void speak(text, { lang: unit.language_code, lesson: true });
  }, [current, unit]);

  const playAudio = useCallback(() => {
    const url = current?.audio_url;
    if (url) {
      const element = audioRef.current ?? new Audio();
      audioRef.current = element;
      if (!element.src || !element.src.endsWith(url)) element.src = url;
      try {
        element.currentTime = 0;
      } catch {
        /* not loaded yet */
      }
      void element.play().catch(() => speakFallback());
      return;
    }
    speakFallback();
  }, [current?.audio_url, speakFallback]);

  // Stop a playing clip when the item changes or the player unmounts.
  useEffect(() => () => audioRef.current?.pause(), [current?.id]);

  // A listening item speaks itself once when it appears.
  useEffect(() => {
    if (status === 'ready' && phase === 'answer' && current?.kind === 'listening') {
      const timer = window.setTimeout(playAudio, 350);
      return () => window.clearTimeout(timer);
    }
  }, [status, phase, current?.id, current?.kind, playAudio]);

  /**
   * Wiktionary glosses carry several senses ("of; 's; used after the thing
   * owned..."). The option buttons show the first sense so they stay readable;
   * the full gloss is still what gets compared, and an exercise whose short
   * forms would collide keeps the full text.
   */
  const optionLabels = useMemo(() => {
    if (!current || current.kind !== 'multiple_choice') return [] as string[];
    const short = current.options.map((option) => firstSense(option));
    return new Set(short).size === short.length ? short : current.options;
  }, [current]);

  const canCheck = useMemo(() => {
    if (!current) return false;
    if (current.kind === 'sentence_build') return picked.length > 0;
    return typed.trim().length > 0;
  }, [current, picked, typed]);

  const check = () => {
    if (!current || !canCheck) return;
    const given = current.kind === 'sentence_build' ? picked.map((i) => current.options[i]) : typed;
    const ok = isCorrect(current, given);
    setWasRight(ok);
    if (ok) setRight((n) => n + 1);
    setPhase('feedback');
  };

  const next = () => {
    if (index + 1 < exercises.length) {
      setIndex(index + 1);
      resetAnswer();
    } else {
      setPhase('summary');
    }
  };

  // Finishing the last exercise is what completes the unit, but only at the
  // pass mark: a session below it is practice, and practice saves nothing.
  useEffect(() => {
    if (phase !== 'summary' || !lesson || !unit || !profile || savedRef.current) return;
    const score = exercises.length ? Math.round((right / exercises.length) * 100) : 100;
    if (lesson.alreadyCompleted || score < PASS_MARK) {
      savedRef.current = true;
      return;
    }
    savedRef.current = true;
    setSaving(true);
    completeUnit(profile.id, unit, { correct: right, total: exercises.length })
      .then(() => refreshProfile())
      .catch(() => {
        savedRef.current = false;
        setSaveError(true);
      })
      .finally(() => setSaving(false));
  }, [phase, lesson, unit, profile, right, exercises.length, refreshProfile]);

  const restart = () => {
    setIndex(0);
    setRight(0);
    setSaveError(false);
    savedRef.current = false;
    resetAnswer();
  };

  const Back = isRTL ? ArrowRight : ArrowLeft;

  if (status === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
        {t('lesson.loading')}
      </div>
    );
  }

  if (status === 'error' || !lesson || !unit) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-10 text-center">
        <p className="mb-4 text-sm text-slate-300">{t('lesson.loadError')}</p>
        <Button variant="secondary" onClick={() => navigate('/app/roadmap')}>
          {t('lesson.backToRoadmap')}
        </Button>
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-10 text-center">
        <p className="mb-4 text-sm text-slate-300">{t('lesson.empty')}</p>
        <Button variant="secondary" onClick={() => navigate('/app/roadmap')}>
          {t('lesson.backToRoadmap')}
        </Button>
      </div>
    );
  }

  const total = exercises.length;

  if (phase === 'summary') {
    const pct = total ? Math.round((right / total) * 100) : 100;
    const passed = pct >= PASS_MARK;
    return (
      <div className="mx-auto w-full max-w-md px-4 py-8">
        <Card className="p-6 text-center">
          <div
            className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
              passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {passed ? <Check size={26} /> : <RotateCcw size={26} />}
          </div>
          <h1 className="text-xl font-bold text-white">
            {passed ? t('lesson.finished') : t('lesson.notPassed')}
          </h1>
          <p className="mt-1 text-sm text-slate-300" dir={contentDir} lang={unit.language_code}>
            {unit.title}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">{t('lesson.score')}</div>
              <div className="mt-1 text-lg font-bold text-white">
                <Num>
                  {right}/{total}
                </Num>
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="text-[11px] uppercase tracking-wide text-slate-400">{t('lesson.accuracy')}</div>
              <div className="mt-1 text-lg font-bold text-white">
                <Num>{pct}%</Num>
              </div>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-300">
            {!passed ? (
              t('lesson.passMarkNote')
            ) : lesson.alreadyCompleted ? (
              t('lesson.alreadyCompleted')
            ) : saving ? (
              t('lesson.saving')
            ) : saveError ? (
              t('lesson.saveError')
            ) : (
              <>
                {t('lesson.xpEarned')} <Num>+{unit.xp_reward} XP</Num>
              </>
            )}
          </p>
          <div className="mt-6 space-y-2">
            {passed ? (
              <Button className="w-full" onClick={() => navigate('/app/roadmap')}>
                {t('lesson.backToRoadmap')}
              </Button>
            ) : (
              <Button className="w-full" onClick={restart}>
                <RotateCcw size={14} /> {t('lesson.practiceAgain')}
              </Button>
            )}
            {passed ? (
              <Button variant="secondary" className="w-full" onClick={restart}>
                <RotateCcw size={14} /> {t('lesson.practiceAgain')}
              </Button>
            ) : (
              <Button variant="secondary" className="w-full" onClick={() => navigate('/app/roadmap')}>
                {t('lesson.backToRoadmap')}
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  const instructionKey = current ? INSTRUCTION_KEYS[current.instruction] : undefined;
  const blankParts = current?.kind === 'fill_blank' ? current.prompt.split(BLANK) : [];
  const bank = current?.kind === 'sentence_build'
    ? current.options.map((piece, i) => ({ piece, i })).filter(({ i }) => !picked.includes(i))
    : [];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/roadmap')}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
          aria-label={t('lesson.backToRoadmap')}
        >
          <Back size={16} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-xs font-semibold text-slate-400">
              {t('lesson.unit')} <Num>{unit.unit_number}</Num>
            </span>
            <span className="shrink-0 text-xs font-bold text-slate-300">
              <Num>
                {index + 1}/{total}
              </Num>
            </span>
          </div>
          <div className="mt-1.5">
            <ProgressBar value={((index + (phase === 'feedback' ? 1 : 0)) / total) * 100} />
          </div>
        </div>
      </div>

      <Card className="p-5">
        <div className="mb-3 text-[11px] font-bold uppercase tracking-wide text-violet-300">
          {instructionKey ? t(instructionKey) : ''}
        </div>

        {current?.kind === 'multiple_choice' && (
          <>
            <p className="mb-4 break-words text-lg font-bold text-white" dir={contentDir} lang={unit.language_code}>
              {current.prompt}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {current.options.map((option, optionIndex) => {
                const selected = typed === option;
                const state = phase === 'feedback'
                  ? option === current.answer
                    ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-100'
                    : selected
                      ? 'border-rose-400/60 bg-rose-500/10 text-rose-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-300'
                  : selected
                    ? 'border-violet-400/70 bg-violet-500/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-violet-400/40';
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={phase === 'feedback'}
                    onClick={() => setTyped(option)}
                    className={`w-full break-words rounded-xl border px-3 py-3 text-start text-sm transition-colors ${state}`}
                    dir={contentDir}
                    lang={unit.language_code}
                    title={option}
                  >
                    {optionLabels[optionIndex] || option}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {current?.kind === 'fill_blank' && (
          <>
            <p className="mb-3 break-words text-base leading-relaxed text-white" dir={contentDir} lang={unit.language_code}>
              {blankParts.map((part, i) => (
                <span key={i}>
                  {part}
                  {i < blankParts.length - 1 && (
                    <span className="mx-1 inline-block min-w-[3rem] border-b-2 border-violet-400/70 align-baseline">&nbsp;</span>
                  )}
                </span>
              ))}
            </p>
            {typeof current.payload?.hint === 'string' && current.payload.hint && (
              <p className="mb-3 text-xs text-slate-400">
                <Lightbulb size={12} className="me-1 inline" />
                {firstSense(String(current.payload.hint))}
              </p>
            )}
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && check()}
              disabled={phase === 'feedback'}
              dir={contentDir}
              lang={unit.language_code}
              placeholder={t('lesson.typeAnswer')}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full rounded-xl border border-white/15 bg-[#141026] px-3 py-3 text-sm text-white outline-none focus:border-violet-400/60"
            />
          </>
        )}

        {current?.kind === 'sentence_build' && (
          <>
            <div
              className="mb-3 flex min-h-[3rem] flex-wrap gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-2"
              dir={contentDir}
              lang={unit.language_code}
            >
              {picked.length === 0 && <span className="px-1 text-xs text-slate-500">{t('lesson.tapWords')}</span>}
              {picked.map((optionIndex, position) => (
                <button
                  key={`${optionIndex}-${position}`}
                  type="button"
                  disabled={phase === 'feedback'}
                  onClick={() => setPicked((prev) => prev.filter((_, j) => j !== position))}
                  className="rounded-lg border border-violet-400/50 bg-violet-500/15 px-2.5 py-1.5 text-sm text-white"
                >
                  {current.options[optionIndex]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2" dir={contentDir} lang={unit.language_code}>
              {bank.map(({ piece, i }) => (
                <button
                  key={`${piece}-${i}`}
                  type="button"
                  disabled={phase === 'feedback'}
                  onClick={() => setPicked((prev) => [...prev, i])}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-sm text-slate-200 hover:border-violet-400/40"
                >
                  {piece}
                </button>
              ))}
            </div>
          </>
        )}

        {current?.kind === 'listening' && (
          <>
            <button
              type="button"
              onClick={playAudio}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-violet-500/10 px-3 py-5 text-sm font-bold text-violet-100 hover:bg-violet-500/15"
            >
              <Volume2 size={18} /> {t('lesson.playAudio')}
            </button>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && check()}
              disabled={phase === 'feedback'}
              dir={contentDir}
              lang={unit.language_code}
              placeholder={t('lesson.typeWhatYouHear')}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full rounded-xl border border-white/15 bg-[#141026] px-3 py-3 text-sm text-white outline-none focus:border-violet-400/60"
            />
          </>
        )}
      </Card>

      {phase === 'feedback' && current && (
        <div
          className={`mt-3 rounded-xl border p-4 ${
            wasRight ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-rose-400/40 bg-rose-500/10'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            {wasRight ? <Check size={16} className="text-emerald-300" /> : <X size={16} className="text-rose-300" />}
            <span className={wasRight ? 'text-emerald-200' : 'text-rose-200'}>
              {wasRight ? t('lesson.correct') : t('lesson.incorrect')}
            </span>
          </div>
          {!wasRight && (
            <div className="mt-2">
              <div className="text-xs text-slate-300">{t('lesson.answerWas')}</div>
              <div className="mt-0.5 text-sm font-bold text-white" dir={contentDir} lang={unit.language_code}>
                {current.kind === 'multiple_choice' ? firstSense(current.answer) : current.answer}
              </div>
            </div>
          )}
          {explain(current) && (
            <p className="mt-2 break-words text-xs leading-relaxed text-slate-300" dir={contentDir} lang={unit.language_code}>
              {explain(current)}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        {phase === 'feedback' ? (
          <Button className="w-full" onClick={next}>
            {index + 1 < total ? t('lesson.next') : t('lesson.finish')}
          </Button>
        ) : (
          <Button className="w-full" disabled={!canCheck} onClick={check}>
            {t('lesson.check')}
          </Button>
        )}
      </div>
    </div>
  );
}

