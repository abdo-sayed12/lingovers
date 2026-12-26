import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Crown, Lock, Send, Sparkles, Square, Volume2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { usePlan } from '@/context/PlanContext';
import { getAIStatus, streamAITutorMessage, type AIStatus } from '@/lib/api';
import { recordActivity } from '@/lib/learning';
import { speak } from '@/lib/tts';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { XP, AI_TUTOR_XP_REPLIES } from '@/lib/xp';

const MODES = [
  { id: 'conversation', labelEn: 'Free Conversation', labelAr: 'محادثة حرة' },
  { id: 'grammar', labelEn: 'Grammar Coach', labelAr: 'شرح القواعد' },
  { id: 'translate', labelEn: 'Translate & Explain', labelAr: 'ترجمة وتحليل' },
  { id: 'exam', labelEn: 'IELTS / CEFR Prep', labelAr: 'تحضير امتحانات' },
];

interface ConversationTopic {
  slug: string;
  title: string;
  summary: string | null;
  cefr_level: string;
  body: { prompt?: string; questions?: string[] };
}

export default function AITutor() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const { plan, monthlyAILimit, isUnlimitedAI } = usePlan();
  const navigate = useNavigate();

  const [status, setStatus] = useState<AIStatus | null>(null);
  const [mode, setMode] = useState('conversation');
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your LingoVerse AI Language Tutor. Ask me anything about grammar, practice a real conversation, or paste a sentence for instant coaching!',
    },
  ]);
  const [input, setInput] = useState('');
  // Conversation topics are prompts for the tutor, not library material: they
  // belong here, where the conversation happens, and nowhere else in the app.
  const [topics, setTopics] = useState<ConversationTopic[]>([]);
  const [topicLevel, setTopicLevel] = useState<'all' | string>('all');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    void getAIStatus().then(setStatus).catch(() => {});
  }, []);

  // The number shown here is the number the server enforces: it comes from
  // public.quota_status, the same row consume_quota charges against. No local
  // guess, and never a limit reported as used when nothing was sent.
  const aiQuota = status?.quotas?.ai_request ?? null;
  const quotaLimit = aiQuota ? aiQuota.limit : status?.limits?.[plan] ?? monthlyAILimit;
  const usedToday = aiQuota?.used ?? 0;
  const isUnlimited = quotaLimit === null || (quotaLimit ?? 0) >= 9999;
  const notInPlan = !isUnlimited && quotaLimit === 0;
  const quotaReached = !isUnlimited && !notInPlan && usedToday >= (quotaLimit ?? 0);
  const quotaPct = isUnlimited ? 0 : notInPlan ? 100 : Math.min(100, Math.round((usedToday / Math.max(1, quotaLimit ?? 1)) * 100));

  useEffect(() => {
    if (!profile) return;
    let mounted = true;
    // .eq() with undefined sends an invalid filter and the query comes back
    // empty, so the level clause is only added when a level is chosen.
    let query = supabase
      .from('content_items')
      .select('slug, title, summary, cefr_level, body')
      .eq('language_code', profile.active_language)
      .eq('category', 'conversation_topic')
      .eq('is_published', true);
    if (topicLevel !== 'all') query = query.eq('cefr_level', topicLevel);
    query
      .order('cefr_level')
      .limit(30)
      .then(({ data, error }) => {
        if (!mounted || error || !data) return;
        setTopics(data as ConversationTopic[]);
      });
    return () => {
      mounted = false;
    };
  }, [profile, topicLevel]);

  const detectReplyLang = (text: string): string => {
    const arCount = (text.match(/[\u0600-\u06FF]/g) || []).length;
    if (arCount >= 4) return 'ar';
    if (/[\u3040-\u30FF]/.test(text)) return 'ja';
    if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
    if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
    if (/[\u0400-\u04FF]/.test(text)) return 'ru';
    return profile?.active_language || 'en';
  };

  const speakReply = (text: string) => {
    // Match the voice to the actual script/language of the reply so Arabic
    // replies use Egyptian Arabic neural speech instead of an English voice.
    void speak(text, { lang: detectReplyLang(text) });
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending || !profile || quotaReached) return;

    const nextMessages = [...messages, { role: 'user' as const, content: trimmed }, { role: 'assistant' as const, content: '' }];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamAITutorMessage(
        {
          message: trimmed,
          mode,
          language: profile.activeLanguage.name,
          level: profile.activeLanguage.level,
          plan,
          usedToday,
          history: messages.slice(-10),
        },
        (token) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: last.content + token };
            }
            return copy;
          });
        },
        controller.signal,
      );

      // XP for a conversation, not per message: the first replies of the day
      // are worth something, endless tapping is not.
      if (usedToday < AI_TUTOR_XP_REPLIES) {
        await recordActivity('ai_tutor_chat', XP.aiTutorReply, `AI Tutor (${mode})`, profile.active_language);
      }
      // Re-read the server's counter so the bar always shows what was really charged.
      void getAIStatus().then(setStatus).catch(() => {});
      await refreshProfile();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Could not reach AI Tutor.');
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header & Model Connection Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase text-violet-300">
            <Bot size={14} className="text-amber-400" />
            {isRTL ? 'مساعد الذكاء الاصطناعي الشخصي' : 'AI LANGUAGE MODEL HUB'}
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            {isRTL ? 'المعلّم الذكي (AI Tutor)' : 'LingoVerse AI Tutor'}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <CEFRBadge level={profile?.activeLanguage.level || 'A1'} />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                status?.connected
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status?.connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              {status?.connected
                ? `Live: ${status.provider.toUpperCase()} (${status.model})`
                : isRTL ? 'جاهز للربط — أضف OPENAI_API_KEY أو GEMINI_API_KEY في backend/.env' : 'Ready for API Key (OPENAI_API_KEY or GEMINI_API_KEY)'}
            </span>
          </div>
        </div>

        {/* Plan Quota Card */}
        <Card className="min-w-[240px] p-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-bold capitalize text-violet-200">
              {isRTL ? `باقة ${plan}` : `${plan} Plan`}
            </span>
            <span className="font-bold text-white">
              {isUnlimited
                ? isRTL ? 'غير محدود ∞' : 'Unlimited ∞'
                : notInPlan
                ? isRTL ? 'غير متاح في باقتك' : 'Not included in your plan'
                : `${usedToday} / ${quotaLimit} ${isRTL ? 'هذا الشهر' : 'this month'}`}
            </span>
          </div>
          {!isUnlimited && <ProgressBar value={quotaPct} />}
          {plan === 'spark' && (
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline"
            >
              <Crown size={12} /> {isRTL ? 'ترقية لذكاء اصطناعي غير محدود' : 'Upgrade for unlimited AI'}
            </button>
          )}
        </Card>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              mode === m.id
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/25'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {isRTL ? m.labelAr : m.labelEn}
          </button>
        ))}
      </div>

      {/* Conversation topics: the roleplay starts from a real prompt, at the
          learner's level, instead of from an empty box. */}
      {topics.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-400">
              {isRTL ? 'مواضيع المحادثة' : 'Conversation topics'}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'A0', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTopicLevel(l)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                    topicLevel === l ? 'bg-violet-600 text-white' : 'border border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {l === 'all' ? (isRTL ? 'كل المستويات' : 'All') : l}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {topics.slice(0, 6).map((t) => (
              <div key={t.slug} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-1 flex items-center gap-2">
                  <CEFRBadge level={t.cefr_level as any} />
                  <span className="text-sm font-bold text-white">{t.title}</span>
                </div>
                {t.body?.prompt && <p className="mb-2 text-xs text-slate-400">{t.body.prompt}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {(t.body?.questions || []).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setMode('conversation');
                        setInput(q);
                      }}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-start text-xs text-slate-200 hover:border-violet-400/60 hover:text-white"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">{error}</div>
      )}

      {/* Chat Workspace */}
      <Card className="flex h-[480px] flex-col p-5">
        <div className="scroll-thin flex-1 space-y-3 overflow-y-auto pe-2">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md'
                    : 'border border-white/10 bg-white/[0.06] text-slate-100'
                }`}
              >
                <div dir="auto">{m.content}</div>
                {m.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => speakReply(m.content)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-300 hover:text-white"
                  >
                    <Volume2 size={12} /> {isRTL ? 'استمع' : 'Listen'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Upgrade Paywall when Free Quota is Exhausted */}
        {notInPlan || quotaReached ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
            <div className="flex items-center gap-3">
              <Lock size={20} className="text-amber-400" />
              <div>
                <div className="text-sm font-bold text-white">
                  {notInPlan
                    ? isRTL
                      ? 'المعلم الذكي مش جزء من الباقة المجانية'
                      : 'The AI tutor is not part of the free plan'
                    : isRTL
                    ? `خلصت ${quotaLimit} طلب ذكاء اصطناعي بتاعت الشهر ده (${usedToday}/${quotaLimit})`
                    : `You used all ${quotaLimit} AI requests included this month (${usedToday}/${quotaLimit})`}
                </div>
                <div className="text-xs text-slate-300">
                  {notInPlan
                    ? isRTL
                      ? 'باقة Flow فيها ٢٠ طلب في الشهر، وFluent فيها طلبات بلا حدود. باقتك الحالية مسموح فيها ٠ طلب.'
                      : 'Flow includes 20 requests a month and Fluent is unlimited. Your current plan allows 0.'
                    : isRTL
                    ? 'الطلبات بتترجع أول الشهر الجاي، أو رقّي لـ Fluent وخليها بلا حدود.'
                    : 'They renew next month, or upgrade to Fluent for unlimited AI.'}
                </div>
              </div>
            </div>
            <Button size="sm" onClick={() => navigate('/pricing')}>
              <Crown size={14} /> {isRTL ? 'عرض الباقات' : 'Upgrade Plan'}
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex gap-2 border-t border-white/10 pt-4">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
              placeholder={isRTL ? 'اسأل المعلّم الذكي عن أي قاعدة أو اكتب جملة للتصحيح...' : 'Ask your AI Tutor anything...'}
              className="flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
            {sending ? (
              <Button variant="secondary" onClick={handleStop}>
                <Square size={14} /> {isRTL ? 'إيقاف' : 'Stop'}
              </Button>
            ) : (
              <Button onClick={() => void handleSend()} disabled={!input.trim()}>
                <Sparkles size={15} /> {isRTL ? 'إرسال' : 'Send'} <Send size={14} />
              </Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
