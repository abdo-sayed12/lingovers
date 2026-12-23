import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Flame, Headphones, LogOut, Search, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { flagUrl, useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

interface SearchHit {
  id: string;
  title: string;
  type: 'story' | 'podcast';
  level: string;
  to: string;
}

export function Topbar() {
  const { profile, switchLanguage, signOut } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [langOpen, setLangOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const searchSeqRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      return;
    }
    const seq = ++searchSeqRef.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const [{ data: stories }, { data: podcasts }] = await Promise.all([
          supabase.from('stories').select('id, title, level').ilike('title', `%${trimmed}%`).limit(4).abortSignal(controller.signal),
          supabase.from('podcasts').select('id, title, level').ilike('title', `%${trimmed}%`).limit(3).abortSignal(controller.signal),
        ]);
        // Ignore stale out-of-order responses
        if (seq !== searchSeqRef.current) return;
        setHits([
          ...(stories || []).map((s: any) => ({ id: s.id, title: s.title, type: 'story' as const, level: s.level, to: `/app/reading/${s.id}` })),
          ...(podcasts || []).map((p: any) => ({ id: p.id, title: p.title, type: 'podcast' as const, level: p.level, to: '/app/listening' })),
        ]);
      } catch {
        // Ignore aborted requests
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const initial = (profile?.name || 'L').charAt(0).toUpperCase();
  const activeLang = profile?.activeLanguage;

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-[#0c091a]/85 px-4 py-3 backdrop-blur-xl lg:px-8">
      <div className="w-10 lg:hidden" />
      <div className="relative max-w-md flex-1">
        <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t('topbar.search')}
          placeholder={t('topbar.search')}
          className="w-full rounded-xl border border-white/10 bg-white/[0.06] py-2 pe-3 ps-9 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
        />
        {hits.length > 0 && (
          <div className="absolute start-0 end-0 top-full z-50 mt-1 rounded-2xl border border-white/15 bg-[#15112a] p-1.5 shadow-2xl">
            {hits.map((h) => (
              <button
                key={`${h.type}-${h.id}`}
                type="button"
                onClick={() => {
                  setQuery('');
                  setHits([]);
                  navigate(h.to);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm text-slate-200 hover:bg-white/10"
              >
                {h.type === 'story' ? <BookOpen size={14} className="text-violet-400" /> : <Headphones size={14} className="text-teal-400" />}
                <span className="flex-1 truncate font-medium">{h.title}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">{h.level}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ms-auto flex items-center gap-2">
        <div className="hidden items-center gap-1.5 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-sm font-bold text-amber-300 md:flex" title={activeLang?.name}>
          <Flame size={14} className="fill-amber-400" /> {activeLang?.streakDays ?? 0}
        </div>
        <div className="hidden items-center gap-1.5 rounded-xl border border-violet-400/20 bg-violet-500/15 px-3 py-1.5 text-sm font-bold text-violet-200 md:flex" title={activeLang?.name}>
          <Zap size={14} className="fill-violet-400" /> {(activeLang?.xpTotal ?? 0).toLocaleString()}
        </div>

        {/* Learning Language Switcher */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={langOpen}
            onClick={() => setLangOpen((value) => !value)}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-white hover:border-violet-400/50"
          >
            <img src={flagUrl(activeLang?.code || 'en')} alt="" className="h-4 w-5 rounded-[3px] object-cover" />
            <span className="hidden text-xs font-bold md:block">
              {(activeLang?.code || 'en').toUpperCase()} · {activeLang?.level || 'A0'}
            </span>
          </button>
          {langOpen && (
            <div className="glass-panel absolute end-0 z-50 mt-2 w-56 rounded-2xl p-1.5 shadow-2xl">
              {(profile?.enrolledLanguages || []).map((l) => (
                <button
                  type="button"
                  key={l.code}
                  onClick={() => {
                    setLangOpen(false);
                    void switchLanguage(l.code);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm hover:bg-white/10 ${
                    l.code === activeLang?.code ? 'bg-violet-500/20 font-bold text-violet-200' : 'text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <img src={flagUrl(l.code)} alt="" className="h-3.5 w-5 rounded-[2px] object-cover" />
                    <span>{l.name}</span>
                  </span>
                  <span className="text-xs text-slate-400">{l.level}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setLangOpen(false);
                  navigate('/app/languages');
                }}
                className="mt-1 w-full border-t border-white/10 px-3 py-2 text-start text-xs font-bold text-amber-300 hover:bg-white/5"
              >
                + {t('topbar.manageLanguages')}
              </button>
            </div>
          )}
        </div>

        {/* Sleek 12-Language UI Popover */}
        <LanguagePopover />

        <div
          title={profile?.email || ''}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-sm font-black text-white shadow-md"
        >
          {initial}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label={t('nav.signOut')}
          title={t('nav.signOut')}
          className="rounded-xl p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}
