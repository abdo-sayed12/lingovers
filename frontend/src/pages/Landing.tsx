import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ChevronRight, Menu, Play, Search, Sparkles, Trophy, Volume2, X } from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE_AR, BRAND_TAGLINE_EN } from '@/config/constants';
import { flagUrl, UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { Animated3DText } from '@/components/ui/Animated3DText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';
import { LingoVerseLogo3D } from '@/components/ui/LingoVerseLogo3D';

const CosmicEarth3D = lazy(() =>
  import('@/components/ui/CosmicEarth3D').then((m) => ({ default: m.CosmicEarth3D })),
);

interface FloatingBubble {
  country: string;
  greeting: string;
  label: string;
  pos: string;
  depth: number;
  delay: string;
  duration: string;
}

// Carefully placed on the outer left & right flanks — zero overlap with center Earth or drag pill
const FLOATING_BUBBLES: FloatingBubble[] = [
  { country: 'es', greeting: 'Hola', label: 'Spanish', pos: 'top-[4%] left-[2%]', depth: 18, delay: '0s', duration: '6.2s' },
  { country: 'fr', greeting: 'Bonjour', label: 'French', pos: 'top-[32%] left-[0%]', depth: 24, delay: '0.9s', duration: '6.8s' },
  { country: 'it', greeting: 'Ciao', label: 'Italian', pos: 'bottom-[22%] left-[2%]', depth: 20, delay: '1.5s', duration: '7.1s' },
  { country: 'jp', greeting: 'こんにちは', label: 'Japanese', pos: 'bottom-[3%] left-[12%]', depth: 16, delay: '0.5s', duration: '6.5s' },
  { country: 'ru', greeting: 'Привет', label: 'Russian', pos: 'top-[4%] right-[2%]', depth: 22, delay: '0.4s', duration: '7.2s' },
  { country: 'tr', greeting: 'Merhaba', label: 'Turkish', pos: 'top-[32%] right-[0%]', depth: 26, delay: '1.2s', duration: '6.4s' },
  { country: 'cn', greeting: '你好', label: 'Chinese', pos: 'bottom-[22%] right-[2%]', depth: 19, delay: '1.8s', duration: '6.9s' },
  { country: 'gb', greeting: 'Hello', label: 'English', pos: 'bottom-[3%] right-[12%]', depth: 15, delay: '0.7s', duration: '7.0s' },
];

export default function Landing() {
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langQuery, setLangQuery] = useState('');

  usePageMeta({
    title: `${BRAND_NAME} — ${isRTL ? BRAND_TAGLINE_AR : BRAND_TAGLINE_EN}`,
    description: t('landing.subtitle'),
    path: '/',
  });

  useEffect(() => {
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
    el.addEventListener('mousemove', onMove);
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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#090714] text-white">
      {/* Subtle 3% cinematic film-grain texture for editorial motion-graphic depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
        }}
      />

      {/* Sculpted radial studio lighting (refined, non-generic) */}
      <div className="pointer-events-none absolute -top-44 left-1/2 h-[560px] w-[1040px] -translate-x-1/2 rounded-full bg-violet-700/18 blur-[150px]" />
      <div className="pointer-events-none absolute left-1/2 top-[34%] h-[380px] w-[380px] -translate-x-1/2 rounded-full bg-amber-500/10 blur-[120px]" />

      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0818]/85 backdrop-blur-xl">
        <nav aria-label="Main Navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 lg:px-8">
          <Link to="/" className="flex flex-shrink-0 items-center">
            <LingoVerseLogo3D size="sm" hideWordmarkBelowSm />
          </Link>

          <div className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#languages" className="hover:text-white">{t('nav.languages')}</a>
            <a href="#preview" className="hover:text-white">{isRTL ? 'المميزات' : 'Features'}</a>
            <Link to="/pricing" className="hover:text-white">{t('nav.pricing')}</Link>
            <Link to="/contact" className="hover:text-white">{isRTL ? 'تواصل معنا' : 'Contact'}</Link>
          </div>

          <div className="flex items-center gap-2">
            <LanguagePopover />
            <Link to="/auth" className="hidden md:block">
              <Button variant="ghost" size="sm" className="whitespace-nowrap">{t('landing.signIn')}</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="min-w-fit whitespace-nowrap px-3.5 sm:px-4">
                <span className="sm:hidden">{isRTL ? 'ابدأ' : 'Start'}</span>
                <span className="hidden sm:inline">{t('landing.startFree')}</span>
                <ArrowRight size={14} />
              </Button>
            </Link>
            <button
              type="button"
              aria-label={mobileMenuOpen ? (isRTL ? 'إغلاق القائمة' : 'Close menu') : (isRTL ? 'فتح القائمة' : 'Open menu')}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-white md:hidden"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#0d0a1c] px-5 py-4 md:hidden">
            <div className="flex flex-col space-y-3 text-sm font-semibold text-slate-200">
              <a href="#languages" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 hover:bg-white/5">
                {t('nav.languages')}
              </a>
              <a href="#preview" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 hover:bg-white/5">
                {isRTL ? 'المميزات' : 'Features'}
              </a>
              <Link to="/pricing" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 hover:bg-white/5">
                {t('nav.pricing')}
              </Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 hover:bg-white/5">
                {isRTL ? 'تواصل معنا' : 'Contact'}
              </Link>
              <div className="flex gap-2 border-t border-white/10 pt-3">
                <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button variant="secondary" size="sm" className="w-full">{t('landing.signIn')}</Button>
                </Link>
                <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                  <Button size="sm" className="w-full">{t('landing.startFree')}</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* FULL-PAGE CENTERED CINEMA HERO STAGE */}
        <section ref={heroRef} className="relative mx-auto max-w-7xl px-4 pb-12 pt-6 lg:px-8 lg:pt-8">
          {/* 1. Centered Monumental Title Lockup */}
          <div className="relative z-20 mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="font-editorial mb-2 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1 text-[11px] font-bold uppercase tracking-widest text-violet-200 backdrop-blur-md"
            >
              <Sparkles size={12} className="text-amber-300" />
              {t('landing.badge')}
            </motion.div>

            <h1 className="block">
              <Animated3DText mouseX={mouse.x} mouseY={mouse.y} className="font-swash text-5xl leading-none sm:text-7xl">
                <span className="text-white">Lingo</span>
                <span className="bg-gradient-to-r from-violet-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                  Verse
                </span>
              </Animated3DText>
            </h1>

            <div className="mt-2.5 flex items-center justify-center gap-3">
              <span className="hidden h-px w-12 bg-gradient-to-r from-transparent to-amber-400/70 sm:block" />
              <h2 className="font-impact text-lg font-extrabold tracking-tight text-slate-100 sm:text-2xl">
                <span>{t('landing.titleLine1')} </span>
                <span className="bg-gradient-to-r from-amber-300 via-amber-200 to-violet-300 bg-clip-text text-transparent">
                  {t('landing.titleLine2')}
                </span>
              </h2>
              <span className="hidden h-px w-12 bg-gradient-to-l from-transparent to-amber-400/70 sm:block" />
            </div>
          </div>

          {/* 2. Full-Width Centered Stage: Real-Human Learners + True 3D Physics Earth + Parallax Flank Greetings */}
          <div className="relative mx-auto mt-3 max-w-6xl">
            <div className="relative aspect-[16/9] max-h-[470px] w-full overflow-hidden rounded-[2rem]">
              {/* Real-human DSLR studio learners backdrop seamlessly blended into #090714 */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  maskImage: 'radial-gradient(ellipse 92% 90% at 50% 50%, black 60%, transparent 100%)',
                  WebkitMaskImage: 'radial-gradient(ellipse 92% 90% at 50% 50%, black 60%, transparent 100%)',
                }}
              >
                <picture>
                  <source srcSet="/hero-cosmic-clean.webp" type="image/webp" />
                  <img
                    src="/hero-cosmic-clean.jpg"
                    alt="LingoVerse learners around the 3D photorealistic Earth"
                    width={1280}
                    height={720}
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </picture>
              </div>

              {/* Subtle orbital energy arc sweeping behind the stage */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[10%] bottom-[12%] h-24 rounded-full border-b border-amber-300/35 blur-[1px]"
                style={{
                  transform: `translate3d(${mouse.x * -8}px, ${mouse.y * -4}px, 0)`,
                  transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />

              {/* Centerpiece: True 3D Photorealistic Physics-Spinning Earth & Orbiting Books */}
              <div className="absolute inset-0 z-10 flex items-center justify-center">
                <Suspense
                  fallback={
                    <div
                      className="h-[320px] w-[320px] animate-spin rounded-full border border-violet-400/30"
                      style={{ animationDuration: '12s' }}
                    />
                  }
                >
                  <CosmicEarth3D size={340} />
                </Suspense>
              </div>

              {/* Crisp Drag Hint — centered cleanly at bottom with zero overlapping bubbles */}
              <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 -translate-x-1/2">
                <span className="font-editorial block whitespace-nowrap rounded-full border border-white/15 bg-[#090714]/85 px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-200 backdrop-blur-md">
                  {isRTL ? 'اسحب الكوكب بيدك لتدويره 3D' : 'DRAG 3D EARTH TO ROTATE'}
                </span>
              </div>
            </div>

            {/* Clean non-overlapping parallax greeting cards on outer left & right flanks */}
            {FLOATING_BUBBLES.map((b) => (
              <div
                key={b.label}
                className={`pointer-events-none absolute ${b.pos} z-20 hidden lg:block`}
                style={{
                  transform: `translate3d(${mouse.x * b.depth}px, ${mouse.y * (b.depth * 0.65)}px, 0) rotate(${mouse.x * (b.depth * 0.12)}deg)`,
                  transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <div
                  className="glass-panel animate-water-float flex items-center gap-2.5 rounded-2xl border border-white/15 bg-[#110d24]/88 px-3.5 py-2 shadow-2xl shadow-black/60 backdrop-blur-xl"
                  style={{ animationDelay: b.delay, animationDuration: b.duration }}
                >
                  <img src={flagUrl(b.country)} alt={`${b.label} flag`} className="h-4 w-6 rounded-[3px] object-cover shadow-sm" />
                  <div className="leading-tight">
                    <div className="font-impact text-xs font-extrabold text-white">{b.greeting}</div>
                    <div className="text-[10px] font-medium text-slate-300">{b.label}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 3. Live Interactive Language Search Bar (centered, right below the Earth) */}
          <div className="relative z-20 mx-auto -mt-2 max-w-2xl">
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
              <Search size={18} className="ms-4 flex-shrink-0 text-slate-300" />
              <input
                id="hero-lang-search"
                type="text"
                value={langQuery}
                onChange={(e) => setLangQuery(e.target.value)}
                placeholder={isRTL ? 'ابحث عن لغة تريد تعلمها... (الإسبانية، الإنجليزية، اليابانية...)' : 'Search a language to master... (Spanish, Arabic, Japanese...)'}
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

          {/* 4. Clean 12-Language Glass Grid (filtered live by search) */}
          <div id="languages" className="mx-auto mt-6 max-w-6xl">
            <h2 className="sr-only">{t('nav.languages')}</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {filteredLanguages.map((l, idx) => (
                <Link
                  key={l.code}
                  to="/auth"
                  className="glass-panel group flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-[#120e26]/75 px-3.5 py-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-400/55 hover:bg-violet-500/15"
                  style={{
                    transform: `translateY(${Math.sin(mouse.x * 2.2 + idx * 0.7) * 2.5}px)`,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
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

          {/* 5. Centered Flagship Sculpted Golden CTA Button (matching reference composition) */}
          <div className="mt-9 flex flex-col items-center text-center">
            <div className="relative inline-flex items-center justify-center">
              {/* Ambient warm golden halo beneath CTA */}
              <div className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-r from-amber-500/35 via-orange-400/35 to-violet-500/35 blur-xl" />
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', stiffness: 360, damping: 20 }}>
                <Link
                  to="/auth"
                  className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full border border-amber-200/60 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-9 py-4 text-lg font-black text-[#120d22] shadow-[0_12px_36px_-6px_rgba(245,158,11,0.65)] transition-all"
                >
                  {/* Kinetic specular sweep on hover */}
                  <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent transition-transform duration-700 group-hover:translate-x-[420%]" />
                  <span className="relative z-10">{t('landing.startFree')}</span>
                  <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#1a1130] text-amber-300 shadow-inner">
                    <Play size={14} className="fill-amber-300 ms-0.5" />
                  </span>
                </Link>
              </motion.div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-300">
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill1')}</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill2')}</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill3')}</span>
              <Link to="/pricing" className="font-bold text-amber-300 underline-offset-4 hover:underline">
                {t('landing.viewPricing')} →
              </Link>
            </div>
          </div>

          {/* Honest Preview Row */}
          <div id="preview" className="mx-auto mt-12 grid max-w-6xl gap-5 md:grid-cols-2">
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
