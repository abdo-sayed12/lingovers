import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, Sparkles, X } from 'lucide-react';
import { BRAND_NAME, LANGUAGES_COUNT } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { startCheckout } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

interface TierItem {
  id: 'spark' | 'flow' | 'fluent' | 'guardian';
  name: string;
  priceMonthly: string;
  priceYearly: string;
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

const TIERS: TierItem[] = [
  {
    id: 'spark',
    name: 'Spark',
    priceMonthly: '$0',
    priceYearly: '$0',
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
    priceMonthly: '$4.99',
    priceYearly: '$2.99',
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
    priceMonthly: '$9.99',
    priceYearly: '$6.99',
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
    priceMonthly: '$99',
    priceYearly: '$99',
    isLifetime: true,
    ctaEn: 'Buy Lifetime',
    ctaAr: 'شراء مدى الحياة',
    featuresEn: ['Everything in Fluent forever', 'One-time payment — no recurring bills', 'All future language & AI updates', 'Founder supporter badge'],
    featuresAr: ['كل مميزات Fluent للأبد', 'دفع مرة واحدة بدون تجديد شهري', 'كل تحديثات اللغات والذكاء الاصطناعي', 'شارة الداعم المؤسس'],
  },
];

export default function Pricing() {
  const { user, profile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();
  const [cycle, setCycle] = useState<'yearly' | 'monthly'>('yearly');
  const [loading, setLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  usePageMeta({
    title: isRTL ? `الباقات والأسعار | ${BRAND_NAME}` : `Pricing Plans | ${BRAND_NAME}`,
    description: `Simple, transparent pricing for ${BRAND_NAME}. Start free on Spark or upgrade for all ${LANGUAGES_COUNT} languages and AI coaching.`,
    path: '/pricing',
  });

  const handleCheckout = async (tier: TierItem) => {
    if (tier.id === 'spark') {
      navigate(user ? '/app' : '/auth');
      return;
    }
    if (!user) {
      navigate(`/auth?returnTo=${encodeURIComponent('/pricing')}`);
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
            ? `وضع التجربة (Demo Mode): أضف مفاتيح Stripe و Price IDs في backend/.env لتفعيل الدفع الحقيقي لباقة ${tier.name}.`
            : `Demo Mode: Add STRIPE_SECRET_KEY & Price IDs in backend/.env to launch real Stripe Checkout for ${tier.name}.`,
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
          <div className="flex items-center gap-3">
            {profile && (
              <span className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-1 text-xs font-bold capitalize text-violet-200">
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
              <span>اشتراك واحد · <span dir="ltr" className="inline-block">{LANGUAGES_COUNT}</span> لغة عالمية</span>
            ) : (
              <span>ONE SUBSCRIPTION · {LANGUAGES_COUNT} LANGUAGES</span>
            )}
          </div>
          <h1 className="mb-3 text-4xl font-extrabold text-white lg:text-5xl">
            {isRTL ? 'خطط واضحة وشفافة.' : 'Simple, transparent pricing.'}
          </h1>
          <p className="text-base text-slate-300 lg:text-lg">
            {isRTL
              ? 'ابدأ مجاناً على باقة Spark، ورقّي في أي وقت لفتح كل اللغات والذكاء الاصطناعي.'
              : 'Start free on Spark. Upgrade anytime when you are ready for all languages and AI coaching.'}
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
                : 'border-amber-400/40 bg-amber-500/15 text-amber-100'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const isCurrent = profile?.plan === tier.id;
            const displayPrice = cycle === 'yearly' ? tier.priceYearly : tier.priceMonthly;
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
                  <span className="text-4xl font-extrabold text-white">{displayPrice}</span>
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

      <Footer />
    </div>
  );
}
