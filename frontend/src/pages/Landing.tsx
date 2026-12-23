import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Menu, Sparkles, Trophy, Volume2, X } from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE_AR, BRAND_TAGLINE_EN } from '@/config/constants';
import { flagUrl, UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { Animated3DText } from '@/components/ui/Animated3DText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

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

const FLOATING_BUBBLES: FloatingBubble[] = [
  { country: 'es', greeting: 'Hola', label: 'Spanish', pos: 'top-[4%] left-[4%]', depth: 18, delay: '0s', duration: '6.2s' },
  { country: 'it', greeting: 'Ciao', label: 'Italian', pos: 'top-[0%] left-[38%]', depth: 24, delay: '0.8s', duration: '7.0s' },
  { country: 'de', greeting: 'Hallo', label: 'German', pos: 'top-[5%] right-[22%]', depth: 16, delay: '1.5s', duration: '6.6s' },
  { country: 'ru', greeting: 'Привет', label: 'Russian', pos: 'top-[14%] right-[1%]', depth: 22, delay: '0.4s', duration: '7.4s' },
  { country: 'fr', greeting: 'Bonjour', label: 'French', pos: 'top-[42%] right-[1%]', depth: 26, delay: '1.1s', duration: '6.4s' },
  { country: 'gb', greeting: 'Hello', label: 'English', pos: 'bottom-[18%] right-[6%]', depth: 15, delay: '2.0s', duration: '7.2s' },
  { country: 'sa', greeting: 'مرحباً', label: 'Arabic', pos: 'bottom-[5%] left-[46%]', depth: 20, delay: '0.6s', duration: '6.8s' },
  { country: 'jp', greeting: 'こんにちは', label: 'Japanese', pos: 'top-[46%] left-[2%]', depth: 25, delay: '1.7s', duration: '7.1s' },
  { country: 'cn', greeting: '你好', label: 'Chinese', pos: 'bottom-[14%] left-[12%]', depth: 19, delay: '0.3s', duration: '6.5s' },
  { country: 'tr', greeting: 'Merhaba', label: 'Turkish', pos: 'bottom-[2%] right-[26%]', depth: 21, delay: '1.3s', duration: '6.9s' },
];

export default function Landing() {
  const { t, isRTL } = useI18n();
  const heroRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#090714] text-white">
      <div className="pointer-events-none absolute -top-36 left-1/2 h-[540px] w-[880px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[140px]" />
      <div className="pointer-events-none absolute right-0 top-1/4 h-96 w-96 rounded-full bg-fuchsia-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/4 h-80 w-80 rounded-full bg-amber-500/10 blur-[120px]" />

      {/* Top Glass Header with Full Mobile Navigation Drawer */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0818]/85 backdrop-blur-xl">
        <nav aria-label="Main Navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 lg:px-8">
          <Link to="/" className="flex flex-shrink-0 items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 font-impact text-sm font-black text-white shadow-lg shadow-violet-500/30">
              LV
            </div>
            <span className="hidden font-swash text-2xl tracking-wide min-[380px]:inline">
              Lingo<span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">Verse</span>
            </span>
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
        {/* Main Cosmic Hero */}
        <section ref={heroRef} className="relative mx-auto max-w-7xl px-5 pb-12 pt-10 lg:px-8 lg:pt-14">
          <div className="grid items-center gap-8 lg:grid-cols-[0.95fr_1.15fr]">
            <div className="relative z-10">
              <div className="font-editorial mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/15 px-4 py-1.5 text-[11px] font-bold uppercase text-violet-200">
                <Sparkles size={12} className="text-amber-300" />
                {t('landing.badge')}
              </div>

              <h1 className="block">
                <Animated3DText mouseX={mouse.x} mouseY={mouse.y} className="font-swash text-6xl leading-none sm:text-7xl">
                  <span className="text-white">Lingo</span>
                  <span className="bg-gradient-to-r from-violet-300 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                    Verse
                  </span>
                </Animated3DText>
              </h1>

              <h2 className="mt-3 block">
                <Animated3DText mouseX={mouse.x} mouseY={mouse.y} delay={0.12} className="font-impact text-3xl font-extrabold tracking-tight sm:text-4xl">
                  <span className="text-white">{t('landing.titleLine1')} </span>
                  <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
                    {t('landing.titleLine2')}
                  </span>
                </Animated3DText>
              </h2>

              <div className="font-brush mt-3 text-base tracking-wide text-amber-300/90">
                {isRTL ? 'تعلّم · استكشف · تواصل مع العالم' : 'Learn · Explore · Connect with the World'}
              </div>

              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300">
                {t('landing.subtitle')}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/auth">
                  <Button size="lg" className="px-7 shadow-xl shadow-violet-600/35">
                    {t('landing.startFree')} <ArrowRight size={16} />
                  </Button>
                </Link>
                <Link to="/pricing">
                  <Button size="lg" variant="secondary">
                    {t('landing.viewPricing')}
                  </Button>
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300">
                <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill1')}</span>
                <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill2')}</span>
                <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> {t('landing.pill3')}</span>
              </div>
            </div>

            {/* Right Cosmic Stage */}
            <div className="relative flex items-center justify-center">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    maskImage: 'radial-gradient(ellipse 90% 88% at 50% 50%, black 62%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 90% 88% at 50% 50%, black 62%, transparent 100%)',
                  }}
                >
                  <picture>
                    <source srcSet="/hero-cosmic-clean.webp" type="image/webp" />
                    <img
                      src="/hero-cosmic-clean.jpg"
                      alt="LingoVerse learners around the 3D cosmic Earth"
                      width={1280}
                      height={720}
                      fetchPriority="high"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </picture>
                </div>

                <div className="absolute inset-0 z-10 flex items-center justify-center">
                  <Suspense fallback={<div className="h-[310px] w-[310px] rounded-full border border-violet-400/30 animate-spin" style={{ animationDuration: '12s' }} />}>
                    <CosmicEarth3D size={310} />
                  </Suspense>
                </div>

                <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 max-w-[92%] -translate-x-1/2">
                  <span className="font-editorial block truncate rounded-full border border-white/15 bg-[#090714]/85 px-3.5 py-1 text-[10px] font-bold uppercase text-violet-200 backdrop-blur-md">
                    {isRTL ? 'اسحب الكوكب بيدك لتدويره 3D' : 'DRAG 3D EARTH TO ROTATE'}
                  </span>
                </div>
              </div>

              {FLOATING_BUBBLES.map((b) => (
                <div
                  key={b.label}
                  className={`pointer-events-none absolute ${b.pos} z-20 hidden sm:block`}
                  style={{
                    transform: `translate3d(${mouse.x * b.depth}px, ${mouse.y * (b.depth * 0.75)}px, 0) rotate(${mouse.x * (b.depth * 0.14)}deg)`,
                    transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <div
                    className="glass-panel animate-water-float flex items-center gap-2 rounded-2xl border border-white/15 bg-[#120e28]/85 px-3 py-1.5 shadow-xl shadow-black/50"
                    style={{ animationDelay: b.delay, animationDuration: b.duration }}
                  >
                    <img src={flagUrl(b.country)} alt={`${b.label} flag`} className="h-4 w-5 rounded-[3px] object-cover shadow-sm" />
                    <div className="leading-tight">
                      <div className="font-impact text-xs font-extrabold text-white">{b.greeting}</div>
                      <div className="text-[9px] font-medium text-slate-300">{b.label}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 12-Language Glowing Pill Bar */}
          <div id="languages" className="mt-10">
            <h2 className="sr-only">{t('nav.languages')}</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {UI_LANGUAGES.map((l, idx) => (
                <Link
                  key={l.code}
                  to="/auth"
                  className="glass-panel group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-all duration-500 hover:-translate-y-1 hover:border-violet-400/60 hover:bg-violet-500/15"
                  style={{
                    transform: `translateY(${Math.sin(mouse.x * 2.5 + idx * 0.7) * 3}px)`,
                  }}
                >
                  <img src={flagUrl(l.country)} alt={`${l.name} flag`} className="h-5 w-7 flex-shrink-0 rounded-[4px] object-cover shadow" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">{l.nativeName}</div>
                    <div className="truncate text-[11px] text-slate-300 group-hover:text-amber-300">{l.greeting}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Honest Preview Row (No fake leaderboard users; clear empty state + live preview label) */}
          <div id="preview" className="mt-10 grid gap-5 md:grid-cols-2">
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
