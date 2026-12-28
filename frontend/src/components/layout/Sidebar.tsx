import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Award, BookOpen, Bot, ClipboardList, Crown, Film, Globe, Headphones, Home, Map as MapIcon, Menu, Mic, PenLine, Settings as SettingsIcon, X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { LingoVerseLogo3D } from '@/components/ui/LingoVerseLogo3D';

export function Sidebar() {
  const loc = useLocation();
  const { profile } = useAuth();
  const { t, isRTL } = useI18n();
  const [open, setOpen] = useState(false);
  const activeLang = profile?.active_language || 'en';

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
    { to: `/app/certificate/${activeLang}`, icon: Award, label: isRTL ? 'الشهادة المعتمدة' : 'Certificate' },
    { to: '/app/settings', icon: SettingsIcon, label: t('nav.settings') },
    { to: '/pricing', icon: Crown, label: t('nav.pricing') },
  ];

  return (
    <>
      <button
        type="button"
        aria-label={isRTL ? 'فتح القائمة الجانبية' : 'Open sidebar'}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed start-3 top-2.5 z-50 rounded-xl border border-white/15 bg-[#120f24]/90 p-2 text-white backdrop-blur lg:hidden"
      >
        <Menu size={20} />
      </button>

      {open && <div className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 z-40 flex h-[100dvh] w-[min(17rem,86vw)] flex-col overflow-hidden border-e border-white/10 bg-[#0d0a1c] transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:bg-[#0d0a1c]/95 lg:backdrop-blur-xl lg:translate-x-0 ${
          isRTL ? 'right-0' : 'left-0'
        } ${open ? 'translate-x-0' : isRTL ? 'translate-x-full' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-2 border-b border-white/10 p-4">
          <Link to="/" className="inline-flex min-w-0 flex-1 items-center" onClick={() => setOpen(false)}>
            <LingoVerseLogo3D size="sm" subtitle="12 Languages · One World" />
          </Link>
          <button
            type="button"
            aria-label={isRTL ? 'إغلاق القائمة الجانبية' : 'Close sidebar'}
            onClick={() => setOpen(false)}
            className="shrink-0 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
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
              {isRTL
                ? 'ذكاء اصطناعي غير محدود + امتحانات CEFR + شهادة موثّقة'
                : 'Unlimited AI + CEFR Exams + Verified Certificate'}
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
