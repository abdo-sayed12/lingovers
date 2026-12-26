import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookmarkPlus, CheckCircle2, Pause, Play, Volume2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { contentDirection } from '@/lib/text';
import { Num } from '@/components/ui/Num';
import { trackStudyTime } from '@/lib/studyTime';
import { getStoryCoverUrl } from '@/lib/storyCovers';
import { supabase } from '@/lib/supabase';
import { bumpSkill, recalculateLanguageProgress, recordActivity } from '@/lib/learning';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import type { CEFRLevel } from '@/types';
import { XP } from '@/lib/xp';

interface Chapter {
  number: number;
  title: string;
  content: string;
}

interface VocabItem {
  word: string;
  ipa?: string;
  meaning: string;
  pos?: string;
}

interface StoryDetail {
  id: string;
  slug?: string;
  title: string;
  author: string;
  level: CEFRLevel;
  genre: string;
  cover: string;
  language_code: string;
  audio_url?: string | null;
  chapters: Chapter[];
  vocab_words: VocabItem[];
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function StoryReader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const [story, setStory] = useState<StoryDetail | null>(null);
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioRate, setAudioRate] = useState(1);

  const toggleStoryAudio = () => {
    if (!audioEl) return;
    if (audioPlaying) audioEl.pause();
    else {
      audioEl.playbackRate = audioRate;
      void audioEl.play().catch(() => {});
    }
  };

  const changeStoryRate = (rate: number) => {
    setAudioRate(rate);
    if (audioEl) audioEl.playbackRate = rate;
  };

  useEffect(() => {
    if (!id || !profile) return;
    let mounted = true;

    async function load() {
      const [{ data: storyRow }, { data: progRow }, { data: vocabRows }] = await Promise.all([
        supabase.from('stories').select('*').eq('id', id).maybeSingle(),
        supabase.from('user_progress').select('status').eq('user_id', profile!.id).eq('content_type', 'story').eq('content_id', id).maybeSingle(),
        supabase.from('vocabulary').select('word').eq('user_id', profile!.id),
      ]);

      if (!mounted) return;
      if (storyRow) {
        setStory(storyRow as StoryDetail);
        setCompleted(progRow?.status === 'completed');
        setSavedWords(new Set((vocabRows || []).map((v: any) => v.word.toLowerCase())));
        if (!progRow) {
          await supabase.from('user_progress').upsert(
            { user_id: profile!.id, content_type: 'story', content_id: storyRow.id, status: 'in_progress', progress_pct: 20 },
            { onConflict: 'user_id,content_type,content_id' },
          );
        }
      }
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [id, profile]);

  // Real reading time, so "minutes studied" stops being permanently zero.
  useEffect(() => {
    if (!profile || !story) return;
    return trackStudyTime({
      userId: profile.id,
      languageCode: story.language_code,
      contentType: 'story',
      contentId: story.id,
    });
  }, [profile, story]);

  const handleSaveWord = async (v: VocabItem) => {
    if (!profile || !story) return;
    const key = v.word.toLowerCase();
    if (savedWords.has(key)) return;
    // Optimistic UI update
    setSavedWords((prev) => new Set(prev).add(key));
    setMessage(isRTL ? `تم حفظ "${v.word}" في دفتر كلماتك.` : `Saved "${v.word}" to your vocabulary deck.`);

    const { error } = await supabase.from('vocabulary').upsert(
      {
        user_id: profile.id,
        word: key,
        ipa: v.ipa || '',
        meaning: v.meaning,
        pos: v.pos || '',
        level: story.level,
        language_code: story.language_code,
        source_type: 'story',
        source_id: story.id,
      },
      { onConflict: 'user_id,word,language_code' },
    );
    if (error) {
      // Roll back on failure
      setSavedWords((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      setMessage(isRTL ? `تعذر حفظ "${v.word}". حاول مرة أخرى.` : `Could not save "${v.word}". Please try again.`);
    }
  };

  const handleComplete = async () => {
    if (!profile || !story || saving) return;
    const wasCompleted = completed;
    setCompleted(true);
    setSaving(true);
    try {
      const { error } = await supabase.from('user_progress').upsert(
        {
          user_id: profile.id,
          content_type: 'story',
          content_id: story.id,
          status: 'completed',
          progress_pct: 100,
          score: 100,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,content_type,content_id' },
      );
      if (error) throw error;

      if (!wasCompleted) {
        // Run independent post-completion updates in parallel
        await Promise.allSettled([
          recordActivity('reading_completed', XP.story, story.title, story.language_code),
          bumpSkill(profile.id, story.language_code, story.level, 'reading', 10),
          recalculateLanguageProgress(profile.id, story.language_code),
        ]);
        await refreshProfile();
        setMessage(
          isRTL ? 'تم إكمال القصة! اتضاف +20 XP لحسابك.' : 'Story completed! +20 XP added to your account.',
        );
      }
    } catch {
      setCompleted(wasCompleted);
      setMessage('Could not save completion. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!story) {
    return <Card className="mx-auto max-w-4xl p-8 text-center text-sm text-slate-500">Loading story...</Card>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/reading')}>
          <ArrowLeft size={15} /> {isRTL ? 'رجوع للمكتبة' : 'Back to Library'}
        </Button>
        <div className="flex items-center gap-2">
          <CEFRBadge level={story.level} size="lg" />
          <span className="text-xs text-slate-500">{story.genre}</span>
        </div>
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="relative h-56 w-full overflow-hidden">
          <img src={getStoryCoverUrl(story.slug)} alt={story.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120f24] via-[#120f24]/30 to-transparent" />
          <div className="absolute bottom-5 start-6 end-6">
            <h1 dir="auto" className="text-3xl font-extrabold text-white drop-shadow">{story.title}</h1>
            <p dir="auto" className="mt-1 text-sm text-slate-300">
              {isRTL ? `بقلم ${story.author}` : `By ${story.author}`}
            </p>
          </div>
        </div>

        {story.audio_url && (
          <div className="border-b border-white/10 bg-[#17122c]/90 px-6 py-4 sm:px-8">
            <audio
              ref={setAudioEl}
              src={story.audio_url}
              preload="metadata"
              onPlay={() => setAudioPlaying(true)}
              onPause={() => setAudioPlaying(false)}
              onEnded={() => setAudioPlaying(false)}
              onTimeUpdate={(e) => setAudioTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                aria-label={audioPlaying ? 'Pause story audio' : 'Play story audio'}
                onClick={toggleStoryAudio}
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 text-white shadow-lg shadow-violet-500/30 transition hover:scale-105"
              >
                {audioPlaying ? <Pause size={18} /> : <Play size={18} className="ms-0.5" />}
              </button>
              <div className="min-w-[180px] flex-1">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-violet-200">
                    <Volume2 size={13} className="text-amber-300" /> {isRTL ? 'استمع للقصة' : 'Listen to this story'}
                  </span>
                  <span className="font-mono text-slate-300" dir="ltr">
                    {formatClock(audioTime)} / {formatClock(audioDuration)}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Audio progress"
                  min={0}
                  max={audioDuration || 100}
                  step={0.1}
                  value={audioTime}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setAudioTime(next);
                    if (audioEl) audioEl.currentTime = next;
                  }}
                  className="h-1.5 w-full cursor-pointer accent-violet-500"
                />
              </div>
              <div className="flex items-center gap-1">
                {[0.75, 1, 1.25].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => changeStoryRate(r)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      audioRate === r ? 'bg-violet-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="space-y-8 p-8">
          {(story.chapters || []).map((ch) => (
            <section key={ch.number}>
              <h2 className="mb-2 flex flex-wrap items-baseline gap-x-2 text-lg font-bold text-violet-200">
                {/* The label is interface, the title is content: keeping them in
                    separate runs stops "Chapter 1" from flipping around English. */}
                <span dir={isRTL ? 'rtl' : 'ltr'} className="shrink-0">
                  {isRTL ? 'الفصل' : 'Chapter'} <Num>{ch.number}</Num>
                </span>
                <span aria-hidden="true" className="shrink-0 text-violet-400/50">
                  ·
                </span>
                <span dir="auto">{ch.title}</span>
              </h2>
              <p dir={contentDirection(story.language_code)} className="font-serif text-lg leading-relaxed text-slate-200">
                {ch.content}
              </p>
            </section>
          ))}
        </div>

        <div className="mx-4 mb-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 sm:mx-8">
          <div className="min-w-0 flex-1 basis-full text-sm leading-relaxed text-slate-400 sm:basis-auto">
            {completed
              ? isRTL ? 'لقد أكملت هذه القصة.' : 'You have completed this story.'
              : isRTL ? (
                  <>
                    خلصت القراءة؟ علّم القصة كمكتملة لتكسب{' '}
                    <Num>+20 XP</Num>.
                  </>
                ) : (
                  'Finished reading? Mark it complete to earn +20 XP.'
                )}
          </div>
          <Button onClick={handleComplete} disabled={saving} variant={completed ? 'secondary' : 'primary'}>
            <CheckCircle2 size={16} />
            {saving
              ? isRTL ? 'جارٍ الحفظ...' : 'Saving...'
              : completed
                ? isRTL ? 'مكتملة' : 'Completed'
                : isRTL ? (
                    <>علّم كمكتملة <Num>(+20 XP)</Num></>
                  ) : (
                    'Mark as Complete (+20 XP)'
                  )}
          </Button>
        </div>
      </Card>

      {story.vocab_words?.length > 0 && (
        <Card className="p-6">
          <h3 className="mb-4 text-lg font-bold">{isRTL ? 'الكلمات الأساسية' : 'Key Vocabulary'}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {story.vocab_words.map((v) => {
              const isSaved = savedWords.has(v.word.toLowerCase());
              return (
                <div key={v.word} className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.05] p-3.5">
                  {/* Word, transcription and definition each own a block line, so
                      they can never overlap at any width or in either direction. */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div dir="auto" className="break-words text-base font-bold leading-snug text-slate-100">{v.word}</div>
                    {v.ipa && (
                      <div dir="ltr" className="break-words text-xs font-normal text-slate-400">
                        {v.ipa}
                      </div>
                    )}
                    <div dir="auto" className="break-words text-xs leading-relaxed text-slate-400">{v.meaning}</div>
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0"
                    variant={isSaved ? 'secondary' : 'outline'}
                    disabled={isSaved}
                    onClick={() => handleSaveWord(v)}
                  >
                    <BookmarkPlus size={13} /> {isSaved ? (isRTL ? 'محفوظة' : 'Saved') : isRTL ? 'حفظ' : 'Save'}
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
