import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Check, ChevronRight, CreditCard, Globe, LogIn, Mail, MoreVertical, Play, Search, Shield, Sparkles, Trophy, Volume2, X,
} from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE_AR, BRAND_TAGLINE_EN } from '@/config/constants';
import { flagUrl, UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';
import { LingoVerseLogo3D } from '@/components/ui/LingoVerseLogo3D';
import { MorphText } from '@/components/ui/MorphText';

const CosmicEarth3D = lazy(() =>
  import('@/components/ui/CosmicEarth3D').then((m) => ({ default: m.CosmicEarth3D })),
);
const ScrollDissolveReveal = lazy(() =>
  import('@/components/ui/ScrollDissolveReveal').then((m) => ({ default: m.ScrollDissolveReveal })),
);

interface FloatingBubble {
  country: string;
  greeting: string;
  label: string;
  pos: string;
  size: 'sm' | 'md';
  depth: number;
  delay: string;
  duration: string;
}

// Positioned exclusively in the open cosmic halo around the 3D Earth (never over people's faces)
const FLOATING_BUBBLES: FloatingBubble[] = [
  { country: 'es', greeting: 'Hola', label: 'Spanish', pos: 'top-[4%] left-[35%]', size: 'md', depth: 16, delay: '0s', duration: '6.2s' },
  { country: 'ru', greeting: 'Привет', label: 'Russian', pos: 'top-[4%] right-[35%]', size: 'sm', depth: 18, delay: '0.4s', duration: '7.1s' },
  { country: 'fr', greeting: 'Bonjour', label: 'French', pos: 'top-[19%] left-[28.5%]', size: 'sm', depth: 22, delay: '0.9s', duration: '6.6s' },
  { country: 'tr', greeting: 'Merhaba', label: 'Turkish', pos: 'top-[19%] right-[28.5%]', size: 'md', depth: 24, delay: '1.2s', duration: '6.4s' },
  { country: 'it', greeting: 'Ciao', label: 'Italian', pos: 'top-[52%] left-[27.5%]', size: 'md', depth: 19, delay: '1.5s', duration: '7.0s' },
  { country: 'cn', greeting: '你好', label: 'Chinese', pos: 'top-[52%] right-[27.5%]', size: 'sm', depth: 20, delay: '1.8s', duration: '6.8s' },
  { country: 'jp', greeting: 'こんにちは', label: 'Japanese', pos: 'bottom-[11%] left-[30.5%]', size: 'sm', depth: 15, delay: '0.5s', duration: '6.5s' },
  { country: 'gb', greeting: 'Hello', label: 'English', pos: 'bottom-[11%] right-[30.5%]', size: 'md', depth: 17, delay: '0.7s', duration: '6.9s' },
];

export default function Landing() {
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  const [langQuery, setLangQuery] = useState('');
  const [earthSize, setEarthSize] = useState(260);

  usePageMeta({
    title: `${BRAND_NAME} — ${isRTL ? BRAND_TAGLINE_AR : BRAND_TAGLINE_EN}`,
    description: t('landing.subtitle'),
    path: '/',
  });

  // Auto-detect exact hero stage width across Mobile, Tablet, Laptop, Desktop & Ultrawide monitors
  // so the 16:9 cinema image NEVER crops any person's face and the 3D Earth scales proportionally!
  useEffect(() => {
    const el = stageRef.current;
    const computeEarth = (width: number) => {
      const proportional = Math.round(width * 0.285);
      setEarthSize(Math.max(106, Math.min(340, proportional)));
    };
    if (!el) {
      computeEarth(Math.min(window.innerWidth - 32, 1152));
      return;
    }
    computeEarth(el.clientWidth);
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width;
        if (w && w > 0) computeEarth(w);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
    const onResize = () => computeEarth(el.clientWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Close 3-dot popup on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    // Only run mouse parallax on fine-pointer desktop devices (zero touch scroll overhead on mobile)
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) return;
    const el = heroRef.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setMouse({ x: nx, y: ny }));
    };
    const onLeave = () => setMouse({ x: 0, y: 0 });
    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return UI_LANGUAGES;
    return UI_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.greeting.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [langQuery]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#090714] text-white">
      {/* Lightweight GPU radial studio lighting (no expensive full-screen feTurbulence or 150px blur compositing) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_70%_at_50%_0%,rgba(124,58,237,0.22),rgba(245,158,11,0.06)_48%,transparent_78%)]"
      />

      {/* Minimal Floating Top Corners — ZERO thick header bar taking vertical height! */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-4 py-3 sm:px-6">
        <nav aria-label="Main Navigation" className="mx-auto flex max-w-7xl items-center justify-between">
          <Link to="/" className="pointer-events-auto inline-flex items-center">
            <LingoVerseLogo3D size="sm" showWordmark={false} />
          </Link>

          <button
            type="button"
            aria-label={menuOpen ? (isRTL ? 'إغلاق القائمة' : 'Close menu') : (isRTL ? 'فتح القائمة والخيارات' : 'Open menu & plans')}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-[#120e26]/85 text-white shadow-xl shadow-black/40 backdrop-blur-xl transition-all hover:scale-105 hover:border-amber-400/60 hover:bg-violet-600/25 active:scale-95"
          >
            {menuOpen ? <X size={20} /> : <MoreVertical size={20} />}
          </button>
        </nav>
      </header>

      {/* Sleek 3-Dot Popup Modal (Contains Pricing, Features, Languages, Auth & Language Switcher) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: -16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-violet-400/30 bg-[#120d26]/95 p-6 shadow-2xl shadow-violet-950/60 backdrop-blur-2xl"
            >
              <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
                <LingoVerseLogo3D size="sm" subtitle={isRTL ? '12 لغة · عالم واحد' : '12 Languages · One World'} />
                <button
                  type="button"
                  aria-label={isRTL ? 'إغلاق' : 'Close'}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-2">
                <Link
                  to="/explore"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-white transition hover:border-emerald-400/60"
                >
                  <span className="flex items-center gap-3">
                    <Globe size={17} className="text-emerald-300" />
                    {isRTL ? 'تصفّح المكتبة والصوتيات مجاناً' : 'Explore Free Library & Audio'}
                  </span>
                  <ChevronRight size={16} className="text-emerald-300" />
                </Link>

                <Link
                  to="/pricing"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-amber-400/25 bg-gradient-to-r from-amber-500/15 to-violet-600/15 px-4 py-3 text-sm font-bold text-white transition hover:border-amber-400/60"
                >
                  <span className="flex items-center gap-3">
                    <CreditCard size={17} className="text-amber-300" />
                    {isRTL ? 'الباقات والأسعار والاشتراكات' : 'Pricing Plans & Subscriptions'}
                  </span>
                  <ChevronRight size={16} className="text-amber-300" />
                </Link>

                <a
                  href="#languages"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-violet-400/40 hover:bg-white/[0.08]"
                >
                  <span className="flex items-center gap-3">
                    <Globe size={17} className="text-violet-300" />
                    {t('nav.languages')}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </a>

                <a
                  href="#showcase"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-violet-400/40 hover:bg-white/[0.08]"
                >
                  <span className="flex items-center gap-3">
                    <Sparkles size={17} className="text-fuchsia-300" />
                    {isRTL ? 'المميزات والتجربة التفاعلية' : 'Features & Immersion'}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </a>

                <Link
                  to="/contact"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-violet-400/40 hover:bg-white/[0.08]"
                >
                  <span className="flex items-center gap-3">
                    <Mail size={17} className="text-teal-300" />
                    {isRTL ? 'تواصل معنا' : 'Contact Us'}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>

                <Link
                  to="/privacy"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white"
                >
                  <span className="flex items-center gap-3">
                    <Shield size={17} className="text-slate-400" />
                    {isRTL ? 'الخصوصية والشروط والاسترجاع' : 'Privacy, Terms & Refunds'}
                  </span>
                  <ChevronRight size={16} className="text-slate-500" />
                </Link>
              </div>

              {/* Interface Language Switcher inside Popup */}
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5">
                <span className="text-xs font-semibold text-slate-300">
                  {isRTL ? 'لغة الواجهة (12 لغة)' : 'Interface Language'}
                </span>
                <LanguagePopover />
              </div>

              {/* Auth Action Buttons */}
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Link to="/auth" onClick={() => setMenuOpen(false)}>
                  <Button variant="secondary" className="w-full whitespace-nowrap px-2 py-2.5 text-[13px]">
                    <LogIn size={15} /> {t('landing.signIn')}
                  </Button>
                </Link>
                <Link to="/auth" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full whitespace-nowrap px-2 py-2.5 text-[13px]">
                    {isRTL ? 'ابدأ مجاناً' : 'Start Free'} <ArrowRight size={15} />
                  </Button>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1">
        {/* FULL-PAGE CENTERED CINEMA HERO — Lifted high right to top of viewport */}
        <section ref={heroRef} className="relative mx-auto max-w-7xl px-4 pb-10 pt-5 sm:pt-6 lg:px-8">
          {/* 1. Centered Monumental Title Lockup */}
          <div className="relative z-20 mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="font-editorial mb-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-violet-200 backdrop-blur-md sm:gap-2 sm:px-3.5 sm:text-[11px] sm:tracking-widest"
            >
              <Sparkles size={12} className="text-amber-300" />
              {t('landing.badge')}
            </motion.div>

            <h1 className="relative flex items-center justify-center">
              <span className="sr-only">LingoVerse</span>
              {/* Subtle cosmic decorative glow + golden filigree accents */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 top-1/2 h-16 -translate-y-1/2 rounded-full bg-gradient-to-r from-violet-600/20 via-fuchsia-500/25 to-amber-400/20 blur-2xl"
              />
              <MorphText
                interval={3200}
                fontSize="clamp(2.75rem, 6.8vw, 4.75rem)"
                fontFamily='"Space Grotesk", sans-serif'
                textClassName="drop-shadow-[0_6px_22px_rgba(139,92,246,0.45)]"
                words={[
                  {
                    text: 'LingoVerse',
                    render: (
                      // The brand is Latin: dir="ltr" keeps it reading LingoVerse
                      // even on the Arabic page, where the page direction would
                      // otherwise lay the two halves out as "VerseLingo".
                      <span dir="ltr" className="inline-flex items-baseline">
                        <span className="text-white">Lingo</span>
                        <span className="bg-gradient-to-r from-violet-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                          Verse
                        </span>
                      </span>
                    ),
                  },
                  {
                    text: 'SPEAK',
                    render: (
                      <span className="bg-gradient-to-r from-amber-200 via-white to-violet-300 bg-clip-text text-transparent">
                        SPEAK
                      </span>
                    ),
                  },
                  {
                    text: 'MASTER',
                    render: (
                      <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent">
                        MASTER
                      </span>
                    ),
                  },
                ]}
              />
            </h1>

            <div className="mt-2 flex items-center justify-center gap-3">
              <span className="hidden h-px w-12 bg-gradient-to-r from-transparent to-amber-400/70 sm:block" />
              <h2 className="font-impact text-base font-extrabold tracking-tight text-slate-100 sm:text-xl lg:text-2xl">
                <span>{t('landing.titleLine1')} </span>
                <span className="bg-gradient-to-r from-amber-300 via-amber-200 to-violet-300 bg-clip-text text-transparent">
                  {t('landing.titleLine2')}
                </span>
              </h2>
              <span className="hidden h-px w-12 bg-gradient-to-l from-transparent to-amber-400/70 sm:block" />
            </div>
          </div>

          {/* 2. Auto-Adaptive 16:9 Cinema Stage (Mobile, Tablet, Laptop, Desktop & Monitor — ZERO face cropping) */}
          <div className="relative mx-auto mt-2 max-w-6xl">
            <div ref={stageRef} className="relative aspect-[16/9] max-h-[460px] w-full overflow-hidden rounded-2xl sm:rounded-[1.75rem]">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  maskImage: 'radial-gradient(ellipse 95% 92% at 50% 50%, black 66%, transparent 100%)',
                  WebkitMaskImage: 'radial-gradient(ellipse 95% 92% at 50% 50%, black 66%, transparent 100%)',
                }}
              >
                <picture>
                  <source
                    srcSet="/hero-cosmic-clean-640.webp 640w, /hero-cosmic-clean.webp 1280w"
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1152px"
                    type="image/webp"
                  />
                  <img
                    src="/hero-cosmic-clean.webp"
                    alt="LingoVerse learners around the 3D photorealistic Earth"
                    width={1280}
                    height={720}
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-contain object-center sm:object-cover"
                  />
                </picture>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[10%] bottom-[12%] h-24 rounded-full border-b border-amber-300/35 blur-[1px]"
                style={{
                  transform: `translate3d(${mouse.x * -8}px, ${mouse.y * -4}px, 0)`,
                  transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />

              {/* Centerpiece: True 3D Photorealistic Physics-Spinning Earth */}
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <Suspense
                  fallback={
                    <div
                      style={{ width: earthSize, height: earthSize, animationDuration: '12s' }}
                      className="animate-spin rounded-full border border-violet-400/30"
                    />
                  }
                >
                  <CosmicEarth3D size={earthSize} />
                </Suspense>
              </div>

              <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2">
                <span className="font-editorial block whitespace-nowrap rounded-full border border-white/15 bg-[#090714]/85 px-3.5 py-1 text-[9px] font-bold uppercase tracking-wider text-violet-200 backdrop-blur-md sm:text-[10px]">
                  {isRTL ? 'اسحب الكوكب بيدك لتدويره 3D' : 'DRAG 3D EARTH TO ROTATE'}
                </span>
              </div>
            </div>

            {FLOATING_BUBBLES.map((b) => {
              const isSmall = b.size === 'sm';
              return (
                <div
                  key={b.label}
                  className={`pointer-events-none absolute ${b.pos} z-20 hidden lg:block`}
                  style={{
                    transform: `translate3d(${mouse.x * b.depth}px, ${mouse.y * (b.depth * 0.65)}px, 0) rotate(${mouse.x * (b.depth * 0.1)}deg)`,
                    transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <div
                    className={`glass-panel animate-water-float flex items-center rounded-full border border-white/14 bg-[#100c20]/82 shadow-xl shadow-black/55 backdrop-blur-xl ${
                      isSmall ? 'gap-1.5 px-2.5 py-1' : 'gap-2 px-3 py-1.5'
                    }`}
                    style={{ animationDelay: b.delay, animationDuration: b.duration }}
                  >
                    <img
                      src={flagUrl(b.country)}
                      alt={`${b.label} flag`}
                      className={isSmall ? 'h-3 w-4 rounded-[2px] object-cover shadow-sm' : 'h-3.5 w-5 rounded-[3px] object-cover shadow-sm'}
                    />
                    <div className="leading-none">
                      <div className={isSmall ? 'font-impact text-[10px] font-bold text-white' : 'font-impact text-[11px] font-extrabold text-white'}>
                        {b.greeting}
                      </div>
                      <div className={isSmall ? 'mt-0.5 text-[8.5px] font-medium text-slate-300/90' : 'mt-0.5 text-[9.5px] font-medium text-slate-300'}>
                        {b.label}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. Live Interactive Language Search Bar */}
          <div className="relative z-20 mx-auto -mt-1 max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate('/auth');
              }}
              className="group relative flex items-center rounded-full border border-violet-400/40 bg-[#120e26]/90 p-1.5 shadow-[0_0_40px_-10px_rgba(124,58,237,0.55)] backdrop-blur-xl transition-all focus-within:border-amber-400/70"
            >
              <label htmlFor="hero-lang-search" className="sr-only">
                {isRTL ? 'ابحث عن لغة تريد تعلمها' : 'Search a language you want to learn'}
              </label>
              <Search size={18} className="ms-3.5 flex-shrink-0 text-slate-300" />
              <input
                id="hero-lang-search"
                type="text"
                value={langQuery}
                onChange={(e) => setLangQuery(e.target.value)}
                placeholder={isRTL ? 'ابحث عن لغة تريد تعلمها...' : 'Search a language to master...'}
                className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label={isRTL ? 'ابدأ التعلم' : 'Start learning'}
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg transition-transform hover:scale-105"
              >
                <ArrowRight size={16} />
              </button>
            </form>
          </div>

          {/* 4. Clean 12-Language Glass Grid */}
          <div id="languages" className="mx-auto mt-5 max-w-6xl">
            <h2 className="sr-only">{t('nav.languages')}</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {filteredLanguages.map((l, idx) => (
                <Link
                  key={l.code}
                  to="/auth"
                  className="glass-panel group flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-[#120e26]/75 px-3 py-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-400/55 hover:bg-violet-500/15"
                  style={{
                    transform: `translateY(${Math.sin(mouse.x * 2.2 + idx * 0.7) * 2}px)`,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <img src={flagUrl(l.country)} alt={`${l.name} flag`} className="h-5 w-7 flex-shrink-0 rounded-[4px] object-cover shadow" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{l.nativeName}</div>
                      <div className="truncate text-[10px] text-slate-300 group-hover:text-amber-300">{l.name}</div>
                    </div>
                  </div>
                  <ChevronRight size={14} className="flex-shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-300" />
                </Link>
              ))}
            </div>
          </div>

          {/* 5. Centered Flagship Sculpted Golden CTA Button (3D Pop Physics) */}
          <div className="mt-8 flex flex-col items-center text-center">
            <div className="relative inline-flex items-center justify-center">
              <div className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-r from-amber-500/35 via-orange-400/35 to-violet-500/35 blur-xl" />
              <Link
                to="/auth"
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-8 py-3.5 text-base font-black text-[#120d22] shadow-[0_7px_0_-1px_#92400e,0_7px_0_0_#fde68a,0_16px_36px_-6px_rgba(245,158,11,0.65)] transition-all duration-150 ease-[cubic-bezier(0,0,0.58,1)] hover:translate-y-[2px] hover:shadow-[0_5px_0_-1px_#92400e,0_5px_0_0_#fde68a,0_10px_24px_-6px_rgba(245,158,11,0.6)] active:translate-y-[7px] active:shadow-[0_0px_0_-1px_#92400e,0_0px_0_0_#fde68a,0_0px_0_0_rgba(0,0,0,0)] sm:px-9 sm:py-4 sm:text-lg"
              >
                <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent transition-transform duration-700 group-hover:translate-x-[420%]" />
                <span className="relative z-10">{t('landing.startFree')}</span>
                <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#1a1130] text-amber-300 shadow-inner">
                  <Play size={14} className="ms-0.5 fill-amber-300" />
                </span>
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill1')}</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill2')}</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill3')}</span>
              <Link to="/pricing" className="font-bold text-amber-300 underline-offset-4 hover:underline">
                {t('landing.viewPricing')} →
              </Link>
            </div>
          </div>
        </section>

        {/* SCROLL-DRIVEN SOBEL-EDGE & FBM PIXEL-DISSOLVE CINEMA TRANSITION */}
        <section id="showcase" className="relative w-full">
          <Suspense fallback={<div className="h-[60vh]" />}>
            <ScrollDissolveReveal
              imageFront="/hero-cosmic-clean.webp"
              imageBack="/covers/the-cartographer-of-quiet-cities.webp"
              titleFront={isRTL ? 'انغماس لغوي حقيقي · اسكرول للاستكشاف' : 'TRUE IMMERSION · SCROLL TO REVEAL'}
              titleBack={isRTL ? 'من القصص الواقعية للبودكاست والمحادثات الذكية' : 'From Real Stories & Podcasts to Human AI Coaching'}
              subtitleBack={
                isRTL
                  ? 'كل كلمة تقرأها أو تسمعها في LingoVerse تتحول فوراً لبطاقة مراجعة ذكية وتدريب نطق وكتابة متوافق مع CEFR.'
                  : 'Every word you read or hear becomes an interactive SRS flashcard, speaking drill, and CEFR milestone.'
              }
            />
          </Suspense>
        </section>

        {/* Honest Preview Row */}
        <section id="preview" className="mx-auto max-w-6xl px-4 pb-14 pt-4 lg:px-8">
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="flex flex-col items-center justify-center p-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
                <Trophy size={22} />
              </div>
              <h2 className="text-base font-bold text-white">
                {isRTL ? 'لوحة المتصدرين الأسبوعية' : 'Weekly CEFR Leaderboard'}
              </h2>
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-300">
                {isRTL
                  ? 'لا توجد بيانات وهمية — سجّل حسابك الآن وابدأ جمع نقاط XP الحقيقية لتتصدر القائمة مع المتعلمين.'
                  : 'No fake rankings — sign up now and earn real XP from lessons, stories, and speaking drills to compete.'}
              </p>
              <Link to="/auth" className="mt-4">
                <Button size="sm" variant="secondary">
                  {isRTL ? 'سجّل للتنافس الآن' : 'Sign up to compete'} <ArrowRight size={14} />
                </Button>
              </Link>
            </Card>

            <Card className="flex flex-col justify-between p-6">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-editorial flex items-center gap-2 text-sm font-bold text-white">
                    <Sparkles size={17} className="text-violet-400" /> {t('landing.aiConversation')}
                  </h2>
                  <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-violet-200">
                    {isRTL ? 'معاينة' : 'Preview'}
                  </span>
                </div>
                <div className="space-y-3" dir="ltr">
                  <div className="flex items-start gap-2.5">
                    <img src={flagUrl('es')} alt="Spanish flag" className="mt-1 h-4 w-6 rounded-[3px] object-cover" />
                    <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm text-slate-200">
                      ¡Hola! Ready to practice real Spanish conversation?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/30">
                      <span>¡Claro, empecemos!</span>
                      <Volume2 size={14} />
                    </div>
                  </div>
                </div>
              </div>

              <Link to="/auth" className="mt-5 block">
                <Button variant="secondary" size="sm" className="w-full justify-between">
                  <span>{isRTL ? 'سجّل دخول لبدء المحادثة الذكية' : 'Sign in to chat with AI Tutor'}</span>
                  <ArrowRight size={14} />
                </Button>
              </Link>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
