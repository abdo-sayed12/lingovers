import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Save, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { analyzeWriting, askWritingCoach } from '@/lib/api';
import { bumpSkill, recordActivity } from '@/lib/learning';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import type { WritingSuggestion } from '@/types';

const COLOR_MAP: Record<string, string> = {
  amber: 'bg-amber-50 border-amber-200 text-amber-900',
  teal: 'bg-teal-50 border-teal-200 text-teal-900',
  indigo: 'bg-violet-500/15 border-violet-400/30 text-violet-100',
};

export default function Writing() {
  const { profile, refreshProfile } = useAuth();
  const [title, setTitle] = useState('The Future of Remote Work');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedLabel, setSavedLabel] = useState('Synced with Supabase');
  const [analyzing, setAnalyzing] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [cefr, setCefr] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<WritingSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachReply, setCoachReply] = useState<string | null>(null);
  const [coachBusy, setCoachBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let mounted = true;
    supabase
      .from('writing_drafts')
      .select('title, content')
      .eq('user_id', profile.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!mounted || !data) return;
        setTitle(data.title || 'My Writing Draft');
        setText(data.content || '');
      });
    return () => {
      mounted = false;
    };
  }, [profile]);

  const handleSaveDraft = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await supabase.from('writing_drafts').upsert(
        { user_id: profile.id, title, content: text, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
      setSavedLabel('Saved just now');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyze = async () => {
    if (!profile) return;
    setAnalyzing(true);
    setError(null);
    try {
      await handleSaveDraft();
      const result = await analyzeWriting(text);
      setScore(result.score);
      setCefr(result.cefr);
      setSummary(result.summary || null);
      setSuggestions(result.suggestions || []);

      await supabase.from('writing_feedback').insert({
        user_id: profile.id,
        score: result.score,
        cefr: result.cefr,
        suggestions: result.suggestions,
        engine: result.engine,
      });
      await recordActivity('writing_analysis', 10, title, profile.active_language);
      await bumpSkill(profile.id, profile.active_language, profile.activeLanguage.level, 'writing', 4);
      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || 'Could not analyse your writing right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAskCoach = async () => {
    if (!coachQuestion.trim() || coachBusy) return;
    setCoachBusy(true);
    try {
      const res = await askWritingCoach(coachQuestion.trim(), text);
      setCoachReply(res.reply);
      setCoachQuestion('');
    } catch (err: any) {
      setCoachReply(err?.message || 'Could not reach AI Coach right now.');
    } finally {
      setCoachBusy(false);
    }
  };

  const acceptSuggestion = (index: number) => {
    const s = suggestions[index];
    if (!s) return;
    setText((prev) => prev.replace(s.before, s.after));
    setSuggestions((prev) => prev.filter((_, i) => i !== index));
    setSavedLabel('Unsaved changes');
  };

  const dismissSuggestion = (index: number) => {
    setSuggestions((prev) => prev.filter((_, i) => i !== index));
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 text-sm text-slate-500">Writing Lab · Saved to Supabase</div>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSavedLabel('Unsaved changes');
            }}
            className="bg-transparent text-2xl font-bold focus:outline-none"
          />
          <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-500" /> {savedLabel}
            </span>
            {cefr && <span className="font-semibold text-brand-primary">Estimated CEFR: {cefr}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void handleSaveDraft()} disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button onClick={() => void handleAnalyze()} disabled={analyzing}>
            <Sparkles size={15} /> {analyzing ? 'Analysing...' : 'Analyse with AI'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSavedLabel('Unsaved changes');
            }}
            placeholder="Write your essay or paragraph here..."
            className="min-h-[460px] w-full resize-none rounded-xl border border-white/15 bg-white/[0.05] p-5 font-serif text-base leading-relaxed text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            spellCheck="false"
          />
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>{wordCount} words</span>
            <span>Click "Analyse with AI" to score and save feedback (+10 XP)</span>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={18} className="text-brand-primary" />
              <h3 className="font-bold">Writing Coach</h3>
            </div>
            {score !== null ? (
              <div className="flex items-center gap-4">
                <ProgressRing value={score} size={84} stroke={8} />
                <div className="flex-1">
                  <div className="text-xs text-slate-500">Overall Score</div>
                  <div className="text-2xl font-bold">
                    {score}
                    <span className="text-base text-slate-400">/100</span>
                  </div>
                  {summary && <div className="mt-1 text-xs text-emerald-700">{summary}</div>}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Write at least a few sentences and click <strong>Analyse with AI</strong> to get CEFR scoring and one-click edits.
              </p>
            )}
          </Card>

          {suggestions.map((s, i) => (
            <Card key={i} className={`border-2 p-4 ${COLOR_MAP[s.color] || COLOR_MAP.indigo}`}>
              <div className="mb-2">
                <div className="text-xs font-bold uppercase tracking-wide opacity-70">
                  {s.type} · {s.label}
                </div>
                <div className="mt-1 text-sm font-semibold">{s.issue}</div>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <div className="line-through opacity-60">{s.before}</div>
                <div className="font-semibold">→ {s.after}</div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="accent" className="flex-1" onClick={() => acceptSuggestion(i)}>
                  ✓ Accept
                </Button>
                <Button size="sm" variant="secondary" onClick={() => dismissSuggestion(i)}>
                  Dismiss
                </Button>
              </div>
            </Card>
          ))}

          <Card className="p-4 space-y-3">
            <div className="text-xs font-bold text-slate-600">Ask AI Writing Coach</div>
            {coachReply && (
              <div className="rounded-xl border border-violet-400/30 bg-violet-500/15 p-3 text-xs leading-relaxed text-violet-100">{coachReply}</div>
            )}
            <div className="flex gap-2">
              <input
                value={coachQuestion}
                onChange={(e) => setCoachQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAskCoach()}
                placeholder="Ask about grammar, tone, vocab..."
                className="flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
              />
              <Button size="sm" onClick={() => void handleAskCoach()} disabled={coachBusy}>
                <ArrowRight size={14} />
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
