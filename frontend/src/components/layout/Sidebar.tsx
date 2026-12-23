import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen, Bot, ClipboardList, Crown, Film, Globe, Headphones, Home, Map as MapIcon, Menu, Mic, PenLine, Settings as SettingsIcon, X,
} from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

export function Sidebar() {
  const loc = useLocation();
  const { t, isRTL } = useI18n();
  const [open, setOpen] = useState(false);

  const nav = [
    { to: '/app', icon: Home, label: t('nav.dashboard') },
    { to: '/app/roadmap', icon: MapIcon, label: t('nav.roadmap') },
    { to: '/app/languages', icon: Globe, label: t('nav.languages') },
    { to: '/app/reading', icon: BookOpen, label: t('nav.reading') },
    { to: '/app/listening', icon: Headphones, label: t('nav.listening') },
    { to: '/app/speaking', icon: Mic, label: t('nav.speaking') },
    { to: '/app/writing', icon: PenLine, label: t('nav.writing') },
    { to: '/app/clips', icon: Film, label: t('nav.clips') },
    { to: '/app/ai-tutor', icon: Bot, label: isRTL ? 'المعلّم الذكي AI' : 'AI Tutor' },
    { to: '/app/test', icon: ClipboardList, label: t('nav.test') },
    { to: '/app/settings', icon: SettingsIcon, label: t('nav.settings') },
    { to: '/pricing', icon: Crown, label: t('nav.pricing') },
  ];

  return (
    <>
      <button
        type="button"
        aria-label={open ? (isRTL ? 'إغلاق القائمة الجانبية' : 'Close sidebar') : (isRTL ? 'فتح القائمة الجانبية' : 'Open sidebar')}
        onClick={() => setOpen(!open)}
        className="fixed start-4 top-4 z-50 rounded-xl border border-white/15 bg-[#120f24]/90 p-2 text-white backdrop-blur lg:hidden"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed top-0 z-40 flex h-screen w-64 flex-col border-e border-white/10 bg-[#0d0a1c]/95 backdrop-blur-xl transition-transform lg:sticky lg:translate-x-0 ${
          isRTL ? 'right-0' : 'left-0'
        } ${open ? 'translate-x-0' : isRTL ? 'translate-x-full' : '-translate-x-full'}`}
      >
        <div className="border-b border-white/10 p-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 font-black text-white shadow-lg shadow-violet-500/30">
              LV
            </div>
            <div>
              <div className="text-lg font-black leading-tight text-white">
                Lingo<span className="bg-gradient-to-r from-violet-400 to-amber-300 bg-clip-text text-transparent">Verse</span>
              </div>
              <div className="text-[10px] text-slate-400">12 Languages · One World</div>
            </div>
          </Link>
        </div>

        <nav className="scroll-thin flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => {
            const active = loc.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'border border-violet-400/30 bg-gradient-to-r from-violet-600/30 to-fuchsia-600/20 text-white shadow-inner'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon size={18} className={active ? 'text-violet-300' : ''} />
                <span>{item.label}</span>
                {active && <div className="ms-auto h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-600/30 via-fuchsia-600/20 to-amber-500/15 p-4 text-white">
            <Crown size={18} className="mb-2 text-amber-400" />
            <div className="text-sm font-bold">{isRTL ? 'ترقية إلى Fluent' : 'Upgrade to Fluent'}</div>
            <div className="mb-3 mt-1 text-xs text-slate-300">
              {isRTL ? 'افتح الـ 12 لغة + ذكاء اصطناعي غير محدود' : 'Unlock all 12 languages + AI'}
            </div>
            <Link
              to="/pricing"
              className="block rounded-xl bg-white py-2 text-center text-xs font-extrabold text-[#120f24] hover:bg-slate-100"
            >
              {isRTL ? 'عرض الباقات ←' : 'See plans →'}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
