import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Check, CheckCircle2, Globe, Loader2, Smartphone, Sparkles, Wallet, X } from 'lucide-react';
import { BRAND_NAME, LANGUAGES_COUNT } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { getGeoPricing, startCheckout, submitEgyptPayment, type GeoPricing } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

interface TierItem {
  id: 'spark' | 'flow' | 'fluent' | 'guardian';
  name: string;
  isLifetime?: boolean;
  highlight?: boolean;
  badgeEn?: string;
  badgeAr?: string;
  ctaEn: string;
  ctaAr: string;
  featuresEn: string[];
  featuresAr: string[];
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
    ctaEn: 'Start Free',
    ctaAr: 'ابدأ مجاناً',
    featuresEn: ['A0–A1 CEFR-aligned lessons', '2 languages included', '5 min audio practice / day', 'Basic placement & quizzes'],
    featuresAr: ['دروس A0–A1 متوافقة مع CEFR', 'لغتان متاحتان', '5 دقائق استماع يومياً', 'اختبارات أساسية'],
    missingEn: ['AI Tutor & Writing Coach', 'Full 12-language library', 'Progress certificate'],
    missingAr: ['المعلم الذكي وتصحيح الكتابة', 'كل الـ 12 لغة', 'شهادة إتمام CEFR'],
  },
  {
    id: 'flow',
    name: 'Flow',
    ctaEn: 'Choose Flow',
    ctaAr: 'اختر باقة Flow',
    featuresEn: [`A0–B1 across all ${LANGUAGES_COUNT} languages`, '20 AI Writing & Speaking checks / mo', 'Unlimited Reading & Podcasts', 'Spaced repetition vocabulary deck'],
    featuresAr: [`مستويات A0–B1 في الـ ${LANGUAGES_COUNT} لغة`, '20 تقييم ذكاء اصطناعي شهرياً', 'قراءة وبودكاست غير محدودين', 'مراجعة الكلمات بالتكرار المتباعد'],
    missingEn: ['Unlimited AI Roleplay', 'C1 mastery & certificate'],
    missingAr: ['محادثة AI غير محدودة', 'مستوى C1 والشهادة'],
  },
  {
    id: 'fluent',
    name: 'Fluent',
    highlight: true,
    badgeEn: 'MOST POPULAR',
    badgeAr: 'الأكثر اختياراً',
    ctaEn: 'Go Fluent',
    ctaAr: 'اشترك في Fluent',
    featuresEn: [`A0–C1 across all ${LANGUAGES_COUNT} languages`, 'Unlimited AI (Tutor, Write, Speak, Roleplay)', 'CEFR progress passport & certificate', 'Priority support & early features'],
    featuresAr: [`كل المستويات A0–C1 في الـ ${LANGUAGES_COUNT} لغة`, 'ذكاء اصطناعي غير محدود (محادثة، كتابة، نطق)', 'جواز تقدم CEFR وشهادة قابلة للتحقق', 'دعم أولوية وميزات مبكرة'],
  },
  {
    id: 'guardian',
    name: 'Guardian',
    isLifetime: true,
    ctaEn: 'Buy Lifetime',
    ctaAr: 'شراء مدى الحياة',
    featuresEn: ['Everything in Fluent forever', 'One-time payment — no recurring bills', 'All future language & AI updates', 'Founder supporter badge'],
    featuresAr: ['كل مميزات Fluent للأبد', 'دفع مرة واحدة بدون تجديد شهري', 'كل تحديثات اللغات والذكاء الاصطناعي', 'شارة الداعم المؤسس'],
  },
];

function formatPrice(amount: number, geo: GeoPricing): string {
  if (geo.currency === 'EGP') {
    return `${amount.toLocaleString('en-US')} ${geo.symbol}`;
  }
  return `${geo.symbol}${amount}`;
}

export default function Pricing() {
  const { user, profile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();

  const [geo, setGeo] = useState<GeoPricing>(DEFAULT_GEO);
  const [cycle, setCycle] = useState<'yearly' | 'monthly'>('yearly');
  const [loading, setLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'info' | 'error' | 'success'; text: string } | null>(null);

  // Egypt 0%-commission local payment modal state
  const [egyptModalTier, setEgyptModalTier] = useState<TierItem | null>(null);
  const [egyptMethod, setEgyptMethod] = useState<'instapay' | 'fawry' | 'vodafone' | 'bank'>('instapay');
  const [transferRef, setTransferRef] = useState('');
  const [submittingEgypt, setSubmittingEgypt] = useState(false);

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
            ? `وضع التجربة (Demo Mode): أضف مفاتيح Stripe أو Lemon Squeezy للدفع الدولي بعملة ${geo.currency}.`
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
    egyptMethod === 'instapay'
      ? egyptInfo?.instapay || 'your-handle@instapay'
      : egyptMethod === 'fawry'
      ? egyptInfo?.fawry || 'Fawry Account / Wallet'
      : egyptMethod === 'vodafone'
      ? egyptInfo?.vodafoneCash || '010XXXXXXXX'
      : egyptInfo?.bankAccount || 'EGXX XXXX XXXX XXXX';

  return (
    <div className="flex min-h-screen flex-col bg-[#090714] text-slate-100">
      <header className="border-b border-white/10 bg-[#0b0818]/90 px-5 py-4 backdrop-blur-xl lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link
            to={user ? '/app' : '/'}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft size={16} /> {user ? (isRTL ? 'العودة للوحة التحكم' : 'Back to Dashboard') : (isRTL ? 'العودة للرئيسية' : 'Back to Home')}
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <Globe size={12} />
              <span dir="ltr">{geo.country} · {geo.currency}</span>
            </span>
            {profile && (
              <span className="hidden rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-bold capitalize text-violet-200 sm:inline-block">
                {isRTL ? `باقتك الحالية: ${profile.plan}` : `Current Plan: ${profile.plan}`}
              </span>
            )}
            <LanguagePopover />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-200">
            <Sparkles size={12} />
            {isRTL ? (
              <span>
                اشتراك واحد · <span dir="ltr" className="inline-block">{LANGUAGES_COUNT}</span> لغة
                {geo.isEgypt ? ' · أسعار مخصصة لمصر بالجنيه المصري (إنستاباي / فوري / تحويل بنكي)' : ''}
              </span>
            ) : (
              <span>
                ONE SUBSCRIPTION · {LANGUAGES_COUNT} LANGUAGES · AUTO-PRICED IN {geo.currency}
              </span>
            )}
          </div>
          <h1 className="mb-3 text-4xl font-extrabold text-white lg:text-5xl">
            {isRTL ? 'خطط واضحة وشفافة.' : 'Simple, transparent pricing.'}
          </h1>
          <p className="text-base text-slate-300 lg:text-lg">
            {isRTL
              ? 'الأسعار تتحدث تلقائياً حسب موقعك الجغرافي (IP). ابدأ مجاناً على Spark ورقّي في أي وقت.'
              : 'Prices automatically adapt to your region by IP. Start free on Spark and upgrade anytime.'}
          </p>

          {/* Billing Cycle Toggle */}
          <div className="mt-6 inline-flex rounded-2xl border border-white/15 bg-white/[0.05] p-1">
            <button
              type="button"
              onClick={() => setCycle('yearly')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                cycle === 'yearly' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isRTL ? 'سنوي (وفر حتى 40%)' : 'Yearly (Save up to 40%)'}
            </button>
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                cycle === 'monthly' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isRTL ? 'شهري' : 'Monthly'}
            </button>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`mx-auto max-w-2xl rounded-2xl border px-4 py-3 text-center text-sm font-medium ${
              notice.type === 'error'
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                : notice.type === 'success'
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-100'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const isCurrent = profile?.plan === tier.id;
            const amount = getTierAmount(tier);
            const displayPrice = formatPrice(amount, geo);
            const periodLabel = tier.isLifetime
              ? isRTL ? 'دفعة واحدة · مدى الحياة' : 'one-time · lifetime'
              : tier.id === 'spark'
              ? isRTL ? 'مجاني للأبد' : 'free forever'
              : cycle === 'yearly'
              ? isRTL ? 'شهرياً · يُدفع سنوياً' : 'per month · billed yearly'
              : isRTL ? 'شهرياً · إلغاء في أي وقت' : 'per month · cancel anytime';

            const features = isRTL ? tier.featuresAr : tier.featuresEn;
            const missing = isRTL ? tier.missingAr : tier.missingEn;

            return (
              <Card
                key={tier.id}
                className={`relative flex flex-col p-6 text-slate-100 ${
                  tier.highlight ? 'shadow-2xl ring-2 ring-violet-500' : 'border-white/10'
                }`}
              >
                {(tier.badgeEn || tier.badgeAr) && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1 text-[10px] font-bold text-white shadow">
                    {isRTL ? tier.badgeAr : tier.badgeEn}
                  </div>
                )}

                <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-violet-300">{tier.name}</h2>

                <div className="mb-1 flex items-baseline gap-1.5" dir="ltr">
                  <span className="text-3xl font-extrabold text-white xl:text-4xl">{displayPrice}</span>
                  <span className="text-sm text-slate-300">
                    /{tier.isLifetime ? (isRTL ? 'مرة واحدة' : 'once') : (isRTL ? 'شهر' : 'mo')}
                  </span>
                </div>
                <div className="mb-5 text-xs text-slate-300">{periodLabel}</div>

                <Button
                  variant={tier.highlight ? 'primary' : 'secondary'}
                  className="mb-5 w-full"
                  onClick={() => void handleCheckout(tier)}
                  disabled={loading === tier.id || isCurrent}
                >
                  {loading === tier.id ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      {isRTL ? 'جاري التحميل...' : 'Loading...'}
                    </>
                  ) : isCurrent ? (
                    isRTL ? 'باقتك الحالية' : 'Current Plan'
                  ) : (
                    isRTL ? tier.ctaAr : tier.ctaEn
                  )}
                </Button>

                <ul className="space-y-2.5 text-xs">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-200">
                      <Check size={14} className="mt-0.5 flex-shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {missing?.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-400">
                      <X size={14} className="mt-0.5 flex-shrink-0 text-slate-500" />
                      <span className="line-through">{f}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      </main>

      {/* Egypt Local Payment Modal (InstaPay / Fawry / Vodafone Cash / Bank — 0% Commission) */}
      {egyptModalTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel relative w-full max-w-lg rounded-3xl border border-violet-400/30 bg-[#120e24] p-6 text-slate-100 shadow-2xl">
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
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-all ${
                    egyptMethod === id
                      ? 'border-violet-400 bg-violet-600/30 text-white'
                      : 'border-white/10 bg-white/[0.05] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-sm">
              <div className="text-xs text-slate-400">{isRTL ? 'حوّل على الحساب / الرقم التالي:' : 'Transfer to:'}</div>
              <div className="mt-1 font-mono text-base font-bold text-amber-300" dir="ltr">
                {activeEgyptTarget}
              </div>
            </div>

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
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
