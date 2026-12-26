import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bot,
  Crown,
  Lock,
  Menu,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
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

interface SavedConversation {
  id: string;
  language_code: string;
  mode: string;
  title: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  isWelcome?: boolean;
}

function makeWelcomeMessage(isRTL: boolean): ChatMessage {
  return {
    role: 'assistant',
    isWelcome: true,
    content: isRTL
      ? 'أهلاً بك! أنا معلمك الذكي في LingoVerse. اسألني في القواعد، تدرّب على محادثة حقيقية، أو ابعت أي جملة للتصحيح — وكل محادثاتنا محفوظة تلقائياً!'
      : 'Hello! I am your LingoVerse AI Language Tutor. Ask me anything about grammar, practice a real conversation, or paste a sentence for instant coaching — all our chats are automatically saved!',
  };
}

function deriveTitle(firstMessage: string): string {
  const clean = firstMessage.replace(/\s+/g, ' ').trim();
  return clean.length > 44 ? `${clean.slice(0, 44)}…` : clean || 'New Conversation';
}

export default function AITutor() {
  const { profile, refreshProfile } = useAuth();
  const { isRTL } = useI18n();
  const { plan, monthlyAILimit } = usePlan();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [status, setStatus] = useState<AIStatus | null>(null);
  const [mode, setMode] = useState('conversation');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(searchParams.get('chat'));
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([makeWelcomeMessage(isRTL)]);

  const [input, setInput] = useState('');
  const [topics, setTopics] = useState<ConversationTopic[]>([]);
  const [topicLevel, setTopicLevel] = useState<'all' | string>('all');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void getAIStatus().then(setStatus).catch(() => {});
  }, []);

  // Auto-scroll chat to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadConversations = useCallback(async (): Promise<SavedConversation[]> => {
    if (!profile) return [];
    const { data, error: err } = await supabase
      .from('ai_conversations')
      .select('id, language_code, mode, title, is_pinned, created_at, updated_at')
      .eq('user_id', profile.id)
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(60);
    if (err || !data) return [];
    const list = data as SavedConversation[];
    setConversations(list);
    return list;
  }, [profile]);

  const openConversation = useCallback(
    async (convId: string) => {
      if (!profile) return;
      setActiveConvId(convId);
      setSearchParams({ chat: convId }, { replace: true });
      setDrawerOpen(false);
      setError(null);

      const { data: convRow } = await supabase
        .from('ai_conversations')
        .select('mode')
        .eq('id', convId)
        .eq('user_id', profile.id)
        .maybeSingle();
      if (convRow?.mode) setMode(convRow.mode);

      const { data: msgRows } = await supabase
        .from('ai_messages')
        .select('id, role, content')
        .eq('conversation_id', convId)
        .eq('user_id', profile.id)
        .order('created_at', { ascending: true })
        .limit(200);

      if (msgRows && msgRows.length > 0) {
        setMessages(msgRows as ChatMessage[]);
      } else {
        setMessages([makeWelcomeMessage(isRTL)]);
      }
    },
    [profile, isRTL, setSearchParams],
  );

  // Initial load: restore ?chat=<id> or the latest saved conversation so refresh never loses chat
  useEffect(() => {
    if (!profile) return;
    let mounted = true;
    (async () => {
      setLoadingHistory(true);
      const list = await loadConversations();
      if (!mounted) return;
      const urlChat = searchParams.get('chat');
      const targetId =
        urlChat && list.some((c) => c.id === urlChat)
          ? urlChat
          : list.length > 0
            ? list[0].id
            : null;
      if (targetId) {
        await openConversation(targetId);
      } else {
        setActiveConvId(null);
        setMessages([makeWelcomeMessage(isRTL)]);
      }
      if (mounted) setLoadingHistory(false);
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const handleNewChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
    setActiveConvId(null);
    setSearchParams({}, { replace: true });
    setMessages([makeWelcomeMessage(isRTL)]);
    setError(null);
    setDrawerOpen(false);
  };

  const handleTogglePin = async (conv: SavedConversation, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextPinned = !conv.is_pinned;
    setConversations((prev) =>
      prev
        .map((c) => (c.id === conv.id ? { ...c, is_pinned: nextPinned } : c))
        .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || b.updated_at.localeCompare(a.updated_at)),
    );
    await supabase
      .from('ai_conversations')
      .update({ is_pinned: nextPinned })
      .eq('id', conv.id)
      .eq('user_id', profile!.id);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    await supabase
      .from('ai_conversations')
      .delete()
      .eq('id', convId)
      .eq('user_id', profile!.id);
    if (activeConvId === convId) {
      handleNewChat();
    }
  };

  // Server-authoritative quota snapshot
  const aiQuota = status?.quotas?.ai_request ?? null;
  const quotaLimit = aiQuota ? aiQuota.limit : status?.limits?.[plan] ?? monthlyAILimit;
  const usedToday = aiQuota?.used ?? 0;
  const isUnlimited = quotaLimit === null || (quotaLimit ?? 0) >= 9999;
  const notInPlan = !isUnlimited && quotaLimit === 0;
  const quotaReached = !isUnlimited && !notInPlan && usedToday >= (quotaLimit ?? 0);
  const quotaPct = isUnlimited
    ? 0
    : notInPlan
      ? 100
      : Math.min(100, Math.round((usedToday / Math.max(1, quotaLimit ?? 1)) * 100));

  useEffect(() => {
    if (!profile) return;
    let mounted = true;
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
      .then(({ data, error: err }) => {
        if (!mounted || err || !data) return;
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

    // Build real conversation history (exclude static welcome message)
    const realHistory = messages
      .filter((m) => !m.isWelcome && m.content.trim().length > 0)
      .slice(-24)
      .map((m) => ({ role: m.role, content: m.content }));

    const baseMessages = messages.filter((m) => !m.isWelcome);
    const nextMessages: ChatMessage[] = [
      ...baseMessages,
      { role: 'user', content: trimmed },
      { role: 'assistant', content: '' },
    ];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setSending(true);

    // 1. Ensure a real Supabase conversation row exists
    let convId = activeConvId;
    if (!convId) {
      const { data: created, error: createErr } = await supabase
        .from('ai_conversations')
        .insert({
          user_id: profile.id,
          language_code: profile.active_language,
          mode,
          title: deriveTitle(trimmed),
        })
        .select('id, language_code, mode, title, is_pinned, created_at, updated_at')
        .single();
      if (!createErr && created) {
        convId = created.id;
        setActiveConvId(convId);
        setSearchParams({ chat: created.id }, { replace: true });
        setConversations((prev) => [created as SavedConversation, ...prev]);
      }
    }

    // 2. Persist user message immediately to Supabase
    if (convId) {
      void supabase.from('ai_messages').insert({
        conversation_id: convId,
        user_id: profile.id,
        role: 'user',
        content: trimmed,
      });
    }

    const controller = new AbortController();
    abortRef.current = controller;
    let fullAssistantReply = '';

    try {
      await streamAITutorMessage(
        {
          message: trimmed,
          mode,
          language: profile.activeLanguage.name,
          level: profile.activeLanguage.level,
          plan,
          usedToday,
          history: realHistory,
        },
        (token) => {
          fullAssistantReply += token;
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

      // 3. Persist assistant reply & bump conversation timestamp in Supabase
      if (convId && fullAssistantReply.trim()) {
        const nowIso = new Date().toISOString();
        await Promise.all([
          supabase.from('ai_messages').insert({
            conversation_id: convId,
            user_id: profile.id,
            role: 'assistant',
            content: fullAssistantReply.trim(),
          }),
          supabase
            .from('ai_conversations')
            .update({ updated_at: nowIso, mode })
            .eq('id', convId)
            .eq('user_id', profile.id),
        ]);
        void loadConversations();
      }

      if (usedToday < AI_TUTOR_XP_REPLIES) {
        await recordActivity('ai_tutor_chat', XP.aiTutorReply, `AI Tutor (${mode})`, profile.active_language);
      }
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

  const pinnedConvs = conversations.filter((c) => c.is_pinned);
  const recentConvs = conversations.filter((c) => !c.is_pinned);

  const renderConvItem = (c: SavedConversation) => {
    const isActive = c.id === activeConvId;
    return (
      <div
        key={c.id}
        onClick={() => void openConversation(c.id)}
        className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
          isActive
            ? 'border-violet-400/60 bg-violet-600/25 text-white'
            : 'border-transparent bg-white/[0.03] text-slate-300 hover:border-white/10 hover:bg-white/[0.07] hover:text-white'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <MessageSquare size={14} className={isActive ? 'flex-shrink-0 text-violet-300' : 'flex-shrink-0 text-slate-500'} />
          <div className="min-w-0 flex-1">
            <div dir="auto" className="truncate font-semibold">
              {c.title}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] uppercase text-slate-400">
              <span>{c.language_code}</span>
              <span>·</span>
              <span>{new Date(c.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-80 transition group-hover:opacity-100">
          <button
            type="button"
            title={c.is_pinned ? (isRTL ? 'إلغاء التثبيت' : 'Unpin') : isRTL ? 'تثبيت المحادثة' : 'Pin chat'}
            onClick={(e) => void handleTogglePin(c, e)}
            className={`rounded-lg p-1.5 transition hover:bg-white/10 ${
              c.is_pinned ? 'text-amber-400' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            {c.is_pinned ? <PinOff size={13} /> : <Pin size={13} />}
          </button>
          <button
            type="button"
            title={isRTL ? 'حذف المحادثة' : 'Delete chat'}
            onClick={(e) => void handleDeleteConversation(c.id, e)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative mx-auto max-w-5xl space-y-5">
      {/* ChatGPT-Style Slide-Out Conversations Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-80 max-w-[85vw] flex-col border-e border-white/15 bg-[#0d0a1c] p-4 text-slate-100 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-white">
                <Bot size={18} className="text-violet-400" />
                <span>{isRTL ? 'سجل المحادثات' : 'Chat History'}</span>
              </div>
              <button
                type="button"
                aria-label="Close chat history"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <Button size="sm" className="mb-4 w-full" onClick={handleNewChat}>
              <Plus size={15} /> {isRTL ? 'محادثة جديدة' : 'New Chat'}
            </Button>

            <div className="scroll-thin flex-1 space-y-4 overflow-y-auto pe-1">
              {conversations.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center text-xs text-slate-400">
                  {isRTL
                    ? 'لا توجد محادثات محفوظة بعد. ابدأ أول محادثة مع المعلم الذكي وستُحفظ تلقائياً هنا.'
                    : 'No saved chats yet. Send your first message and it will be saved automatically.'}
                </div>
              ) : (
                <>
                  {pinnedConvs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        {isRTL ? 'المحادثات المثبّتة' : 'Pinned'}
                      </div>
                      {pinnedConvs.map(renderConvItem)}
                    </div>
                  )}

                  {recentConvs.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {isRTL ? 'المحادثات الأخيرة' : 'Recent'}
                      </div>
                      {recentConvs.map(renderConvItem)}
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Header & Model Connection Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          {/* 3-line Chat History Drawer Trigger */}
          <button
            type="button"
            aria-label={isRTL ? 'فتح قائمة المحادثات' : 'Open chat history'}
            onClick={() => setDrawerOpen(true)}
            className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white transition hover:border-violet-400/60 hover:bg-violet-600/20"
          >
            <Menu size={19} />
          </button>

          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase text-violet-300">
              <Bot size={14} className="text-amber-400" />
              {isRTL ? 'مساعد الذكاء الاصطناعي الشخصي' : 'AI LANGUAGE TUTOR'}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-white">
                {isRTL ? 'المعلّم الذكي (AI Tutor)' : 'LingoVerse AI Tutor'}
              </h1>
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex items-center gap-1 rounded-xl border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200 transition hover:bg-violet-500/25 hover:text-white"
              >
                <Plus size={13} /> {isRTL ? 'محادثة جديدة' : 'New Chat'}
              </button>
            </div>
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
                  ? isRTL ? 'متصل وجاهز للمحادثة' : 'Online & Ready'
                  : isRTL ? 'جاري التجهيز...' : 'Connecting...'}
              </span>
              {conversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300 hover:border-violet-400/40 hover:text-white"
                >
                  <MessageSquare size={11} /> {conversations.length} {isRTL ? 'محادثة محفوظة' : 'saved'}
                </button>
              )}
            </div>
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

      {/* Conversation topics */}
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
      <Card className="flex h-[500px] flex-col p-5">
        <div ref={scrollRef} className="scroll-thin flex-1 space-y-3 overflow-y-auto pe-2">
          {loadingHistory ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-14 w-2/3 rounded-2xl bg-white/10" />
              <div className="ms-auto h-10 w-1/3 rounded-2xl bg-violet-500/20" />
              <div className="h-16 w-3/4 rounded-2xl bg-white/10" />
            </div>
          ) : (
            messages.map((m, i) => (
              <div key={m.id || i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md'
                      : 'border border-white/10 bg-white/[0.06] text-slate-100'
                  }`}
                >
                  <div dir="auto">{m.content}</div>
                  {m.role === 'assistant' && m.content.trim().length > 0 && (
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
            ))
          )}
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
