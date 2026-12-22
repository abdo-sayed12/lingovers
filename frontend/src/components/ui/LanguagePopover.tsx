import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { flagUrl, UI_LANGUAGES, useI18n } from '@/context/I18nContext';

/**
 * Sleek Cosmic Glass 3x4 Grid Popover for switching the 12 UI languages
 * (replaces plain HTML <select> dropdowns with colorful real flags + greetings).
 */
export function LanguagePopover() {
  const { lang, setLangCode } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition-all hover:border-violet-400/60 hover:bg-violet-500/15"
      >
        <img src={flagUrl(lang.country)} alt={lang.name} className="h-4 w-5 rounded-[3px] object-cover shadow-sm" />
        <span>{lang.nativeName}</span>
        <ChevronDown size={13} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="glass-panel absolute end-0 top-full z-50 mt-2.5 w-[330px] rounded-2xl p-3 shadow-2xl sm:w-[390px]">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2 px-1">
            <span className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
              <Globe size={13} className="text-violet-400" /> 12 Languages · {lang.dir.toUpperCase()}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">Instant UI Switch</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {UI_LANGUAGES.map((item) => {
              const active = item.code === lang.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setLangCode(item.code);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-start transition-all ${
                    active
                      ? 'border-violet-400 bg-violet-500/25 text-white shadow-md shadow-violet-600/20'
                      : 'border-white/5 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:bg-white/[0.08]'
                  }`}
                >
                  <img src={flagUrl(item.country)} alt={item.name} className="h-4 w-5 flex-shrink-0 rounded-[3px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-bold leading-tight">{item.nativeName}</div>
                    <div className="truncate text-[10px] text-slate-400">{item.greeting}</div>
                  </div>
                  {active && <Check size={12} className="flex-shrink-0 text-amber-300" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
