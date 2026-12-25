import * as React from 'react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, type Transition } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Globe,
  Headphones,
  Infinity as InfinityIcon,
  Layers,
  Loader2,
  MessageSquare,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { BRAND_NAME, LANGUAGES_COUNT } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { getGeoPricing, startCheckout, submitEgyptPayment, type GeoPricing } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { LiquidButton } from '@/components/ui/LiquidButton';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';
import { LingoVerseLogo3D } from '@/components/ui/LingoVerseLogo3D';

type BillingCycle = 'monthly' | 'yearly';

interface TierFeature {
  labelEn: string;
  labelAr: string;
  icon: React.ReactNode;
}

interface TierItem {
  id: 'spark' | 'flow' | 'fluent' | 'guardian';
  name: string;
  descEn: string;
  descAr: string;
  accent: string;
  glow?: number;
  isLifetime?: boolean;
  featured?: boolean;
  badgeEn?: string;
  badgeAr?: string;
  ctaEn: string;
  ctaAr: string;
  features: TierFeature[];
  missingEn?: string[];
  missingAr?: string[];
}

const DEFAULT_GEO: GeoPricing = {
  country: 'US',
  countryName: 'Global',
  currency: 'USD',
  symbol: '$',
  isEgypt: false,
  prices: {
    spark: { monthly: 0, yearly: 0 },
    flow: { monthly: 4.99, yearly: 2.99 },
    fluent: { monthly: 9.99, yearly: 6.99 },
    guardian: { once: 99 },
  },
};

const TIERS: TierItem[] = [
  {
    id: 'spark',
    name: 'Spark',
    descEn: 'Start exploring LingoVerse with CEFR lessons, placement testing, and daily listening.',
    descAr: 'ابدأ رحلتك في LingoVerse مع دروس CEFR واختبار تحديد المستوى والاستماع اليومي.',
    accent: '#6366f1',
    glow: 0.9,
    ctaEn: 'Start Free',
    ctaAr: 'ابدأ مجاناً',
    features: [
      { labelEn: 'A0–A1 CEFR-aligned lessons', labelAr: 'دروس A0–A1 متوافقة مع CEFR', icon: <BookOpen /> },
      { labelEn: '2 languages included', labelAr: 'لغتان متاحتان للتعلم', icon: <Globe /> },
      { labelEn: '5 min audio practice / day', labelAr: '5 دقائق استماع يومياً', icon: <Headphones /> },
      { labelEn: 'Placement test & quizzes', labelAr: 'اختبار مستوى وتقييمات أساسية', icon: <Zap /> },
      { labelEn: 'In-app completion card', labelAr: 'بطاقة إنجاز داخل التطبيق', icon: <Award /> },
    ],
    missingEn: ['AI Tutor & Writing Coach', `Full ${LANGUAGES_COUNT}-language library`, 'Downloadable certificate'],
    missingAr: ['المعلم الذكي وتصحيح الكتابة', `كل الـ ${LANGUAGES_COUNT} لغة`, 'شهادة قابلة للتحميل'],
  },
  {
    id: 'flow',
    name: 'Flow',
    descEn: 'For consistent learners building real reading, listening, and vocabulary fluency.',
    descAr: 'للمتعلمين المستمرين لبناء طلاقة حقيقية في القراءة والاستماع والمفردات.',
    accent: '#38bdf8',
    glow: 0.78,
    ctaEn: 'Choose Flow',
    ctaAr: 'اختر باقة Flow',
    features: [
      { labelEn: `A0–B1 across all ${LANGUAGES_COUNT} languages`, labelAr: `مستويات A0–B1 في الـ ${LANGUAGES_COUNT} لغة`, icon: <Globe /> },
      { labelEn: '20 AI Writing & Speaking checks / mo', labelAr: '20 تقييم ذكاء اصطناعي شهرياً', icon: <Mic /> },
      { labelEn: 'Unlimited Reading & Podcasts', labelAr: 'قراءة وبودكاست غير محدودين', icon: <Headphones /> },
      { labelEn: 'Spaced repetition vocabulary deck', labelAr: 'مراجعة الكلمات بالتكرار المتباعد', icon: <Layers /> },
      { labelEn: 'Downloadable completion certificate', labelAr: 'شهادة إتمام قابلة للتحميل', icon: <Award /> },
    ],
    missingEn: ['Unlimited AI Roleplay', 'C1 mastery & verifiable certificate'],
    missingAr: ['محادثة AI غير محدودة', 'مستوى C1 وشهادة قابلة للتحقق'],
  },
  {
    id: 'fluent',
    name: 'Fluent',
    descEn: 'Complete mastery from zero to C1 with unlimited 3-provider AI coaching and certification.',
    descAr: 'إتقان كامل من الصفر حتى C1 مع معلم ذكاء اصطناعي غير محدود وشهادة معتمدة.',
    accent: '#c084fc',
    glow: 0.95,
    featured: true,
    badgeEn: 'Popular',
    badgeAr: 'الأكثر اختياراً',
    ctaEn: 'Go Fluent',
    ctaAr: 'اشترك في Fluent',
    features: [
      { labelEn: `A0–C1 across all ${LANGUAGES_COUNT} languages`, labelAr: `كل المستويات A0–C1 في الـ ${LANGUAGES_COUNT} لغة`, icon: <Globe /> },
      { labelEn: 'Unlimited AI (Tutor, Write, Speak, Roleplay)', labelAr: 'ذكاء اصطناعي غير محدود (محادثة، كتابة، نطق)', icon: <MessageSquare /> },
      { labelEn: 'Verifiable certificate with a public check page', labelAr: 'شهادة قابلة للتحقق بصفحة فحص عامة', icon: <Award /> },
      { labelEn: 'Priority support & early features', labelAr: 'دعم أولوية وميزات مبكرة', icon: <Sparkles /> },
    ],
  },
  {
    id: 'guardian',
    name: 'Guardian',
    descEn: 'Pay once and unlock every language, AI upgrade, and future feature forever.',
    descAr: 'ادفع مرة واحدة وافتح كل اللغات وتحديثات الذكاء الاصطناعي مدى الحياة.',
    accent: '#34d399',
    glow: 0.82,
    isLifetime: true,
    ctaEn: 'Buy Lifetime',
    ctaAr: 'شراء مدى الحياة',
    features: [
      { labelEn: 'Everything in Fluent forever', labelAr: 'كل مميزات Fluent للأبد', icon: <InfinityIcon /> },
      { labelEn: 'One-time payment — no recurring bills', labelAr: 'دفع مرة واحدة بدون تجديد شهري', icon: <ShieldCheck /> },
      { labelEn: 'All future language & AI updates', labelAr: 'كل تحديثات اللغات والذكاء الاصطناعي', icon: <Sparkles /> },
      { labelEn: 'Founder supporter badge', labelAr: 'شارة الداعم المؤسس', icon: <Crown /> },
    ],
  },
];

const BILLING_CYCLES: BillingCycle[] = ['monthly', 'yearly'];

// Short, stiff spring keeps every tab switch under ~250ms so the UI feels instant.
const SNAPPY: Transition = { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 };
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Masks an element down to a 1px ring so its background becomes a gradient border.
const RING_MASK: React.CSSProperties = {
  padding: 1,
  WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
  WebkitMaskComposite: 'xor',
  maskComposite: 'exclude',
};

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export default function Pricing() {
  const { user, profile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();

  const [geo, setGeo] = useState<GeoPricing>(DEFAULT_GEO);
  const [cycle, setCycle] = useState<BillingCycle>('yearly');
  const [loading, setLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'info' | 'error' | 'success'; text: string } | null>(null);

  // Egypt 0%-commission local payment modal state
  const [egyptModalTier, setEgyptModalTier] = useState<TierItem | null>(null);
  const [egyptMethod, setEgyptMethod] = useState<'instapay' | 'fawry' | 'vodafone' | 'bank'>('instapay');
  const [transferRef, setTransferRef] = useState('');
  const [submittingEgypt, setSubmittingEgypt] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState(false);

  usePageMeta({
    title: isRTL ? `الباقات والأسعار | ${BRAND_NAME}` : `Pricing Plans | ${BRAND_NAME}`,
    description: `Simple, transparent pricing for ${BRAND_NAME}. Auto-localized by IP (EGP, EUR, USD) across all ${LANGUAGES_COUNT} languages.`,
    path: '/pricing',
  });

  useEffect(() => {
    let active = true;
    getGeoPricing()
      .then((data) => {
        if (active && data?.currency) setGeo(data);
      })
      .catch(() => {
        // Keep default USD gracefully if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const getTierAmount = (tier: TierItem): number => {
    if (tier.id === 'guardian') return geo.prices.guardian.once;
    if (tier.id === 'spark') return 0;
    return cycle === 'yearly' ? geo.prices[tier.id].yearly : geo.prices[tier.id].monthly;
  };

  const handleCheckout = async (tier: TierItem) => {
    if (tier.id === 'spark') {
      navigate(user ? '/app' : '/auth');
      return;
    }
    if (!user) {
      navigate(`/auth?returnTo=${encodeURIComponent('/pricing')}`);
      return;
    }

    // Egypt visitors: open 0%-commission InstaPay / Fawry / Vodafone Cash / Bank modal
    if (geo.isEgypt) {
      setEgyptModalTier(tier);
      setTransferRef('');
      setNotice(null);
      return;
    }

    setLoading(tier.id);
    setNotice(null);
    try {
      const result = await startCheckout(tier.id, tier.isLifetime ? 'monthly' : cycle);
      if (result.mode === 'demo' || result.url.startsWith('#')) {
        setNotice({
          type: 'info',
          text: isRTL
            ? `وضع التجربة (Demo Mode): أضف مفاتيح الدفع الدولي (Paddle / Stripe) لتفعيل الدفع بعملة ${geo.currency}.`
            : `Demo Mode: Configure international checkout keys in backend/.env to launch live ${geo.currency} checkout for ${tier.name}.`,
        });
      } else {
        window.location.href = result.url;
      }
    } catch (e: any) {
      setNotice({
        type: 'error',
        text: e?.message || (isRTL ? 'تعذر بدء عملية الدفع. حاول مرة أخرى.' : 'Checkout failed. Please try again.'),
      });
    } finally {
      setLoading(null);
    }
  };

  const handleEgyptPaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!egyptModalTier) return;
    const perMonth = getTierAmount(egyptModalTier);
    const totalDue = egyptModalTier.isLifetime ? perMonth : cycle === 'yearly' ? perMonth * 12 : perMonth;

    setSubmittingEgypt(true);
    try {
      await submitEgyptPayment({
        plan: egyptModalTier.id,
        cycle: egyptModalTier.isLifetime ? 'lifetime' : cycle,
        method: egyptMethod,
        reference: transferRef.trim(),
        amountEgp: totalDue,
      });
      setEgyptModalTier(null);
      setNotice({
        type: 'success',
        text: isRTL
          ? `تم استلام طلب التحويل بنجاح (مرجع: ${transferRef.trim()})! سيتم تفعيل باقة ${egyptModalTier.name} على حسابك فور مراجعة التحويل.`
          : `Transfer reference (${transferRef.trim()}) received! Your ${egyptModalTier.name} plan will be activated once verified.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || (isRTL ? 'يرجى إدخال رقم العملية أو رقم الموبايل بشكل صحيح.' : 'Please enter a valid transfer reference.'),
      });
    } finally {
      setSubmittingEgypt(false);
    }
  };

  const egyptInfo = geo.egyptPaymentInfo;
  const activeEgyptTarget =
    egyptMethod === 'fawry'
      ? egyptInfo?.fawry || '5078 0867 1810 6417'
      : egyptMethod === 'vodafone'
      ? egyptInfo?.vodafoneCash || '010XXXXXXXX'
      : egyptInfo?.bankAccount || '5078 0867 1810 6417';

  const handleCopyTarget = () => {
    const clean = activeEgyptTarget.replace(/\s+/g, '');
    navigator.clipboard?.writeText(clean).then(() => {
      setCopiedTarget(true);
      setTimeout(() => setCopiedTarget(false), 1800);
    }).catch(() => {});
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cx(
          '[--ps-lit:#ffffff] [--ps-edge-top:rgba(255,255,255,0.06)] [--ps-edge-bottom:rgba(255,255,255,0.02)] [--ps-glow:44%] [--ps-glow-soft:16%] [--ps-dot:rgba(255,255,255,0.04)] [--ps-orb:rgba(196,181,253,0.04)]',
          'relative isolate flex min-h-screen flex-col overflow-x-clip bg-[#08070f] text-white',
        )}
      >
        {/* Top cosmic radial spotlight */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(55%_75%_at_50%_0%,rgba(139,92,246,0.18),rgba(245,158,11,0.05)_48%,transparent_78%)]"
        />
        {/* Film grain */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.045]"
          style={{ backgroundImage: NOISE }}
        />

        {/* Minimal Cosmic Top Bar */}
        <header className="relative z-20 border-b border-white/[0.06] bg-[#090714]/75 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                to={user ? '/app' : '/'}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-violet-400/40 hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowLeft size={14} className={isRTL ? 'rotate-180' : ''} />
                <span>{user ? (isRTL ? 'لوحة التحكم' : 'Dashboard') : (isRTL ? 'الرئيسية' : 'Home')}</span>
              </Link>
              <Link to="/" className="hidden sm:inline-flex">
                <LingoVerseLogo3D size="sm" showWordmark />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                <Globe size={12} />
                <span dir="ltr">
                  {geo.country} · {geo.currency}
                </span>
              </span>
              {profile && (
                <span className="hidden rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-[11px] font-semibold capitalize text-violet-200 md:inline-block">
                  {isRTL ? `باقتك: ${profile.plan}` : `Plan: ${profile.plan}`}
                </span>
              )}
              <LanguagePopover />
            </div>
          </div>
        </header>

        {/* Main Pricing Section */}
        <main className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col items-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <motion.header
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="flex flex-col items-center text-center"
          >
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/10 bg-[#171329] px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-violet-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <Tag className="size-3 text-amber-400" aria-hidden />
              {isRTL ? (
                <span>
                  الباقات والأسعار · <span dir="ltr" className="inline-block">{LANGUAGES_COUNT}</span> لغة
                </span>
              ) : (
                <span>PRICING · {LANGUAGES_COUNT} LANGUAGES</span>
              )}
            </span>

            {/* Negative tracking squeezes the Arabic joins until they read as a
                tatweel, so Arabic keeps its natural spacing. */}
            <h1
              className={`mt-5 bg-gradient-to-b from-white via-[#f3eeff] to-[#c4b5fd] bg-clip-text text-[36px] font-bold leading-[1.08] text-transparent [filter:drop-shadow(0_4px_12px_rgba(139,92,246,0.28))] sm:text-5xl lg:text-[58px] ${
                isRTL ? 'tracking-normal' : 'tracking-[-0.03em]'
              }`}
            >
              {isRTL ? 'خطط واضحة وشفافة.' : 'Plans and Pricing'}
            </h1>

            <p className="mt-4 max-w-[540px] text-sm leading-[1.6] text-[#a9a4bd] sm:text-[15px]">
              {isRTL
                ? geo.isEgypt
                  ? 'الأسعار مخصصة لمصر بالجنيه المصري (إنستاباي / فوري / فودافون كاش / تحويل بنكي بدون عمولة). ابدأ مجاناً على Spark ورقّي في أي وقت.'
                  : 'الأسعار تتحدث تلقائياً حسب موقعك الجغرافي (IP). ابدأ مجاناً على Spark ورقّي في أي وقت.'
                : `Prices adapt automatically to your region (${geo.currency}). Start free on Spark and scale up anytime.`}
            </p>
          </motion.header>

          {/* Snappy Spring Billing Toggle */}
          <BillingToggle
            value={cycle}
            onChange={setCycle}
            labels={{
              monthly: isRTL ? 'دفع شهري' : 'Bill Monthly',
              yearly: isRTL ? 'دفع سنوي' : 'Bill Annually',
            }}
            discountLabel={isRTL ? 'وفر ٤٠٪' : '-40%'}
          />

          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className={cx(
                'mt-6 w-full max-w-2xl rounded-2xl border px-4 py-3 text-center text-sm font-medium',
                notice.type === 'error'
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                  : notice.type === 'success'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-100',
              )}
            >
              {notice.text}
            </motion.div>
          )}

          {/* Tactile Cards Grid */}
          <div className="mt-10 grid w-full max-w-sm grid-cols-1 items-stretch gap-5 sm:max-w-none sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
            {TIERS.map((tier, index) => (
              <PricingCard
                key={tier.id}
                tier={tier}
                index={index}
                billing={cycle}
                geo={geo}
                amount={getTierAmount(tier)}
                isRTL={isRTL}
                isCurrent={profile?.plan === tier.id}
                isLoading={loading === tier.id}
                onSelect={() => void handleCheckout(tier)}
              />
            ))}
          </div>

          <p className="mt-11 text-center text-[13px] text-[#8f89a6] sm:text-sm">
            {isRTL
              ? 'ابدأ رحلتك بدون أي مخاطرة — لا حاجة لبطاقة بنكية في باقة Spark المجانية.'
              : 'Start your journey risk free — no credit card required on the Spark Free plan.'}
          </p>
        </main>

        {/* Egypt Local Payment Modal (InstaPay / Fawry / Vodafone Cash / Bank — 0% Commission) */}
        <AnimatePresence>
          {egyptModalTier && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={SNAPPY}
                className="relative w-full max-w-lg rounded-3xl border border-violet-400/30 bg-[#120e24] p-6 text-slate-100 shadow-2xl"
              >
                <button
                  type="button"
                  aria-label={isRTL ? 'إغلاق' : 'Close'}
                  onClick={() => setEgyptModalTier(null)}
                  className="absolute end-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={18} />
                </button>

                <h2 className="text-xl font-extrabold text-white">
                  {isRTL ? `الدفع داخل مصر — باقة ${egyptModalTier.name}` : `Pay in Egypt — ${egyptModalTier.name}`}
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  {isRTL
                    ? 'دفع مباشر بالجنيه المصري بدون أي عمولات إضافية (إنستاباي / فوري / فودافون كاش / تحويل بنكي).'
                    : 'Direct EGP transfer with 0% extra fees (InstaPay, Fawry, Vodafone Cash, or Bank Transfer).'}
                </p>

                <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-center">
                  <div className="text-xs text-emerald-200">{isRTL ? 'المبلغ المطلوب تحويله' : 'Amount Due'}</div>
                  <div className="mt-1 text-2xl font-black text-white" dir="ltr">
                    {(egyptModalTier.isLifetime
                      ? getTierAmount(egyptModalTier)
                      : cycle === 'yearly'
                      ? getTierAmount(egyptModalTier) * 12
                      : getTierAmount(egyptModalTier)
                    ).toLocaleString('en-US')}{' '}
                    EGP
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      ['instapay', 'InstaPay', Smartphone],
                      ['fawry', isRTL ? 'فوري' : 'Fawry', Wallet],
                      ['vodafone', isRTL ? 'فودافون كاش' : 'Vodafone', Smartphone],
                      ['bank', isRTL ? 'تحويل بنكي' : 'Bank', Building2],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setEgyptMethod(id)}
                      className={cx(
                        'flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-all',
                        egyptMethod === id
                          ? 'border-violet-400 bg-violet-600/30 text-white'
                          : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/10',
                      )}
                    >
                      <Icon size={13} /> {label}
                    </button>
                  ))}
                </div>

                {egyptMethod === 'instapay' ? (
                  <div className="mt-4 flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
                    <div className="mb-2.5 text-xs font-semibold text-violet-200">
                      {isRTL
                        ? 'افتح تطبيق InstaPay وامسح الـ QR Code مباشرة للتحويل'
                        : 'Open InstaPay app & scan this QR Code directly to pay'}
                    </div>
                    <div className="overflow-hidden rounded-2xl bg-white p-2.5 shadow-xl shadow-black/40">
                      <img
                        src="/instapay-qr.webp"
                        alt="InstaPay QR Code"
                        width={184}
                        height={184}
                        className="h-44 w-44 object-contain sm:h-48 sm:w-48"
                      />
                    </div>
                    <div className="mt-2.5 text-[11px] text-slate-400">
                      {isRTL ? 'بدون أي عمولات إضافية · شبكة المدفوعات اللحظية (IPN)' : '0% extra fees · Instant Payment Network (IPN)'}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-sm">
                    <div className="text-xs text-slate-400">
                      {egyptMethod === 'fawry' || egyptMethod === 'bank'
                        ? isRTL
                          ? 'حوّل على رقم كارت فوري / التحويل البنكي:'
                          : 'Transfer to Fawry / Bank Card Number:'
                        : isRTL
                        ? 'حوّل على رقم فودافون كاش:'
                        : 'Transfer to Vodafone Cash:'}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div className="font-mono text-base font-bold tracking-wider text-amber-300" dir="ltr">
                        {activeEgyptTarget}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyTarget}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        {copiedTarget ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        <span>{copiedTarget ? (isRTL ? 'تم النسخ' : 'Copied') : (isRTL ? 'نسخ' : 'Copy')}</span>
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleEgyptPaymentSubmit} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="egypt-ref" className="mb-1 block text-xs font-semibold text-slate-200">
                      {isRTL ? 'رقم العملية أو رقم الموبايل اللي حوّلت منه' : 'Transfer Reference / Sender Phone'}
                    </label>
                    <input
                      id="egypt-ref"
                      required
                      value={transferRef}
                      onChange={(e) => setTransferRef(e.target.value)}
                      placeholder={isRTL ? 'مثال: 01012345678 أو رقم مرجع التحويل' : 'e.g. 01012345678 or Ref #12345'}
                      className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-violet-400 focus:outline-none"
                    />
                  </div>
                  <Button type="submit" disabled={submittingEgypt} className="w-full py-3">
                    <CheckCircle2 size={15} />
                    {submittingEgypt ? '...' : isRTL ? 'تأكيد إرسال التحويل وتفعيل الباقة' : 'Submit Transfer & Activate Plan'}
                  </Button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <Footer />
      </div>
    </MotionConfig>
  );
}

function BillingToggle({
  value,
  onChange,
  labels,
  discountLabel,
}: {
  value: BillingCycle;
  onChange: (value: BillingCycle) => void;
  labels: Record<BillingCycle, string>;
  discountLabel?: string | null;
}) {
  const pillId = React.useId();
  const refs = React.useRef<Record<BillingCycle, HTMLButtonElement | null>>({ monthly: null, yearly: null });

  const onKeyDown = (event: React.KeyboardEvent) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = BILLING_CYCLES.indexOf(value);
    const next =
      event.key === 'Home'
        ? BILLING_CYCLES[0]
        : event.key === 'End'
        ? BILLING_CYCLES[BILLING_CYCLES.length - 1]
        : BILLING_CYCLES[
            (index + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) + BILLING_CYCLES.length) %
              BILLING_CYCLES.length
          ];
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label="Billing cycle"
      onKeyDown={onKeyDown}
      className="mt-8 inline-flex items-center rounded-full border border-white/[0.08] bg-[#141026] p-[3px] shadow-[inset_0_1px_3px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.05)]"
    >
      {BILLING_CYCLES.map((cycle) => {
        const active = cycle === value;
        return (
          <button
            key={cycle}
            ref={(node) => {
              refs.current[cycle] = node;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onPointerDown={(event) => {
              if (event.button === 0 && event.pointerType === 'mouse') onChange(cycle);
            }}
            onClick={() => onChange(cycle)}
            className={cx(
              'relative inline-flex h-[30px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-violet-400/60',
              active ? 'text-white' : 'text-slate-300 hover:text-white',
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                transition={SNAPPY}
                className="absolute inset-0 rounded-full border border-violet-400/35 bg-[linear-gradient(180deg,#4c1d95,#2e1065)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_3px_10px_rgba(139,92,246,0.45)]"
              />
            )}
            <span className="relative">{labels[cycle]}</span>
            {cycle === 'yearly' && discountLabel && (
              <span className="relative rounded-full bg-emerald-500/20 px-1.5 py-px text-[10px] font-semibold text-emerald-300">
                {discountLabel}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function PricingCard({
  tier,
  index,
  billing,
  geo,
  amount,
  isRTL,
  isCurrent,
  isLoading,
  onSelect,
}: {
  tier: TierItem;
  index: number;
  billing: BillingCycle;
  geo: GeoPricing;
  amount: number;
  isRTL: boolean;
  isCurrent: boolean;
  isLoading: boolean;
  onSelect: () => void;
}) {
  const accent = tier.accent;
  const light = tier.featured ? 'color-mix(in oklab, var(--accent) 35%, var(--ps-lit))' : 'var(--accent)';
  const strength = tier.featured ? [85, 45] : [45, 25];
  const borderLight = `radial-gradient(65% 40% at 0% 0%, color-mix(in oklab, ${light} ${strength[0]}%, transparent) 0%, color-mix(in oklab, ${light} ${strength[1]}%, transparent) 45%, transparent 100%)`;

  // Cursor spotlight via CSS variables: no React re-render on pointer move.
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  };

  const periodLabel = tier.isLifetime
    ? isRTL
      ? '/مرة واحدة'
      : '/once'
    : isRTL
    ? '/شهر'
    : '/mo';

  const subPeriodLabel = tier.isLifetime
    ? isRTL
      ? 'دفعة واحدة · مدى الحياة'
      : 'one-time · lifetime access'
    : tier.id === 'spark'
    ? isRTL
      ? 'مجاني للأبد'
      : 'free forever'
    : billing === 'yearly'
    ? isRTL
      ? 'شهرياً · يُدفع سنوياً'
      : 'per month · billed yearly'
    : isRTL
    ? 'شهرياً · إلغاء في أي وقت'
    : 'per month · cancel anytime';

  const featuresHeading = isRTL ? 'أبرز المميزات' : 'Stand out features';
  const missingList = isRTL ? tier.missingAr : tier.missingEn;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.06 * index }}
      onPointerMove={onPointerMove}
      style={{ '--accent': accent } as React.CSSProperties}
      className={cx(
        'group/card relative isolate flex flex-col overflow-hidden rounded-3xl p-6',
        'shadow-[0_0_0_1px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.03),0_30px_60px_-28px_rgba(0,0,0,0.9)]',
        tier.featured
          ? 'bg-[linear-gradient(180deg,#1c1535,#130e24)]'
          : 'bg-[linear-gradient(180deg,#151128,#100d1e)]',
      )}
    >
      {/* Accent wash across the top, weighted to the corner */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          opacity: tier.glow ?? 0.78,
          background:
            'radial-gradient(90% 140px at 16% 0%, color-mix(in oklab, var(--accent) var(--ps-glow), transparent) 0%, color-mix(in oklab, var(--accent) var(--ps-glow-soft), transparent) 52%, transparent 100%)',
        }}
      />
      {/* Halftone dots inside the glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--ps-dot) 0.75px, transparent 1.15px)',
          backgroundSize: '3px 3px',
          WebkitMaskImage: 'radial-gradient(58% 34% at 0% 0%, #000, transparent 80%)',
          maskImage: 'radial-gradient(58% 34% at 0% 0%, #000, transparent 80%)',
        }}
      />
      {/* Cursor spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
        style={{
          background:
            'radial-gradient(260px circle at var(--spot-x, 50%) var(--spot-y, 0%), color-mix(in oklab, var(--accent) 14%, transparent), transparent 70%)',
        }}
      />
      {/* Half-lit orb */}
      <div
        aria-hidden
        className="pointer-events-none absolute end-[7%] top-3 -z-10 aspect-square w-[34%] rounded-full border border-[var(--ps-orb)]"
        style={{
          background:
            'linear-gradient(90deg, var(--ps-orb), color-mix(in oklab, var(--ps-orb) 60%, transparent) 50%, transparent 50%)',
        }}
      />
      {/* Gradient border: top-lit hairline with soft corner light that brightens on hover */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-85 transition-opacity duration-300 group-hover/card:opacity-100"
        style={{
          ...RING_MASK,
          background: `${borderLight}, linear-gradient(180deg, var(--ps-edge-top), var(--ps-edge-bottom))`,
        }}
      />

      {/* Top Row: Gel Tile + Badge */}
      <div className="flex h-[24px] items-center justify-between">
        <PlanIcon />
        {(tier.badgeEn || tier.badgeAr) && (
          <span className="inline-flex h-[22px] items-center gap-1 rounded-full border border-violet-300/25 bg-[linear-gradient(180deg,rgba(139,92,246,0.35),rgba(109,40,217,0.28))] px-2.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-violet-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_8px_rgba(139,92,246,0.35)]">
            <Star className="size-2.5 fill-amber-300 text-amber-300" aria-hidden />
            {isRTL ? tier.badgeAr : tier.badgeEn}
          </span>
        )}
      </div>

      {/* Tier Name */}
      <h2 className="mt-6 text-base font-semibold tracking-[0.01em] text-white">{tier.name}</h2>

      {/* Animated Rolling Price */}
      <AnimatedPrice amount={amount} billing={billing} geo={geo} periodLabel={periodLabel} />
      <div className="mt-1.5 text-[11px] font-medium text-[#958fad]">{subPeriodLabel}</div>

      {/* Description */}
      <p className="mt-3.5 min-h-[2.6lh] text-[13px] leading-[1.55] text-[#a7a1be]">
        {isRTL ? tier.descAr : tier.descEn}
      </p>

      {/* CTA Button — Liquid Ink Physics */}
      <LiquidButton
        type="button"
        variant={tier.featured ? 'gold' : 'default'}
        fillColor={tier.featured ? '#f59e0b' : tier.accent}
        activeTextColor={tier.featured ? '#160d02' : '#090714'}
        borderColor={tier.featured ? 'rgba(251, 191, 36, 0.7)' : 'rgba(255, 255, 255, 0.14)'}
        onClick={onSelect}
        disabled={isLoading || isCurrent}
        className={cx(
          'mt-6 h-[42px] w-full rounded-xl text-sm font-bold',
          tier.featured
            ? 'bg-[linear-gradient(135deg,rgba(245,158,11,0.22),rgba(147,51,234,0.35))] shadow-[0_8px_24px_-6px_rgba(168,85,247,0.5)]'
            : 'bg-white/[0.04]',
        )}
      >
        {isLoading ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>{isRTL ? 'جاري التحميل...' : 'Loading...'}</span>
          </>
        ) : isCurrent ? (
          <span>{isRTL ? 'باقتك الحالية' : 'Current Plan'}</span>
        ) : (
          <span>{isRTL ? tier.ctaAr : tier.ctaEn}</span>
        )}
      </LiquidButton>

      {/* Hairline Divider + Stand out features */}
      <div className="mt-7 flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1 bg-white/[0.08]" />
        <span className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.04em] text-[#7f7996]">
          {featuresHeading}
        </span>
        <span className="h-px flex-1 bg-white/[0.08]" />
      </div>

      {/* Features List */}
      <ul className="mt-6 flex-1 space-y-3.5" aria-label={`${tier.name} features`}>
        {tier.features.map((feat, i) => (
          <li key={i} className="flex items-start gap-2.5 text-[13px] leading-5 text-[#ece9f8]">
            <span
              aria-hidden
              className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-4"
              style={{ color: 'color-mix(in oklab, var(--accent) 75%, white)' }}
            >
              {feat.icon}
            </span>
            <span>{isRTL ? feat.labelAr : feat.labelEn}</span>
          </li>
        ))}
        {missingList?.map((item, i) => (
          <li key={`m-${i}`} className="flex items-start gap-2.5 text-[12.5px] leading-5 text-[#6e6885]">
            <X className="mt-0.5 size-4 shrink-0 text-[#58526e]" aria-hidden />
            <span className="line-through">{item}</span>
          </li>
        ))}
      </ul>
    </motion.article>
  );
}

function PlanIcon() {
  return (
    <span
      aria-hidden
      className="relative block size-[22px] rounded-[6px]"
      style={{
        background:
          'radial-gradient(130% 130% at 28% 22%, color-mix(in oklab, var(--accent) 45%, white) 0%, color-mix(in oklab, var(--accent) 62%, white) 36%, color-mix(in oklab, var(--accent) 90%, white) 68%, color-mix(in oklab, var(--accent) 92%, black) 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.75), inset 0 -1px 1px color-mix(in oklab, var(--accent) 50%, black), 0 0 12px color-mix(in oklab, var(--accent) 38%, transparent), 0 4px 10px rgba(0,0,0,0.65)',
      }}
    />
  );
}

function AnimatedPrice({
  amount,
  billing,
  geo,
  periodLabel,
}: {
  amount: number;
  billing: BillingCycle;
  geo: GeoPricing;
  periodLabel: string;
}) {
  const numberClass = 'text-[36px] font-semibold leading-none tracking-[-0.025em] sm:text-[38px]';
  const direction = billing === 'yearly' ? 1 : -1;
  const formattedNumber = amount.toLocaleString('en-US');

  return (
    <p className="mt-4 flex h-10 items-baseline gap-1 text-white" dir="ltr">
      {geo.currency !== 'EGP' && <span className={numberClass}>{geo.symbol}</span>}
      <span className={cx('relative inline-flex overflow-hidden tabular-nums', numberClass)}>
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.span
            key={`${geo.currency}-${formattedNumber}`}
            custom={direction}
            variants={{
              enter: (d: number) => ({ y: `${d * 60}%`, opacity: 0, filter: 'blur(4px)' }),
              center: { y: '0%', opacity: 1, filter: 'blur(0px)' },
              exit: (d: number) => ({ y: `${d * -60}%`, opacity: 0, filter: 'blur(4px)' }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="inline-block"
          >
            {formattedNumber}
          </motion.span>
        </AnimatePresence>
      </span>
      {geo.currency === 'EGP' && <span className="text-lg font-semibold text-violet-200">{geo.symbol}</span>}
      <span className="text-sm text-[#8f8aa6]">{periodLabel}</span>
    </p>
  );
}
