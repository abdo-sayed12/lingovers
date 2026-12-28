import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, BadgeCheck, Download, Lock, Printer, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { CertificateSeal, SignaturePlaceholder } from '@/components/ui/CertificateArt';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Num } from '@/components/ui/Num';
import { loadLanguageProgress } from '@/lib/learning';
import type { ProgressResult } from '@/lib/progress';
import {
  NotEligibleError,
  PlanRequiredError,
  certificatePdfUrl,
  getCertificatePolicy,
  getPlanEntitlement,
  issueCertificate,
  type Certificate as CertificateRecord,
  type PlanEntitlement,
} from '@/lib/certificates';

const DEFAULT_THRESHOLD = 80;

/**
 * The learner's certificate for one language, in that language, printed from
 * the same fields the server renders into the PDF.
 *
 * Three states, matching the plan ladder the server enforces (migration 026):
 *   Spark             a completion card inside the app, shown from day one
 *   Flow              the completion certificate, downloadable, not published
 *   Fluent and above  the verifiable certificate with its public check page
 */
export default function Certificate() {
  const { languageCode = 'en' } = useParams();
  const { profile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();

  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [blocked, setBlocked] = useState<{ progress: number; threshold: number } | null>(null);
  const [breakdown, setBreakdown] = useState<ProgressResult | null>(null);
  const [planGate, setPlanGate] = useState<{ message: string; requiredPlan: string } | null>(null);
  const [entitlement, setEntitlement] = useState<PlanEntitlement | null>(null);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setBlocked(null);
    setPlanGate(null);

    (async () => {
      const [plan, policy] = await Promise.all([
        getPlanEntitlement(),
        getCertificatePolicy().catch(() => null),
      ]);

      if (!mounted) return;
      setEntitlement(plan);
      if (policy?.threshold) setThreshold(policy.threshold);

      // A plan without a certificate never asks the server to issue one: the
      // card is built here, so the learner never sees a refusal for a feature
      // the page already told him is not in his plan.
      if (plan && plan.certificate_tier === 'none') {
        setLoading(false);
        return;
      }

      try {
        const result = await issueCertificate(languageCode);
        if (mounted) setCertificate(result);
      } catch (cause) {
        if (!mounted) return;
        if (cause instanceof PlanRequiredError) {
          setPlanGate({ message: cause.message, requiredPlan: cause.requiredPlan });
        } else if (cause instanceof NotEligibleError) {
          setBlocked({ progress: cause.progress, threshold: cause.threshold || DEFAULT_THRESHOLD });
          if (profile) {
            loadLanguageProgress(profile.id, languageCode)
              .then((result) => {
                if (mounted) setBreakdown(result);
              })
              .catch(() => {});
          }
        } else {
          setError(cause instanceof Error ? cause.message : 'Could not open this certificate.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [languageCode]);

  const languageName =
    certificate?.language_name ||
    profile?.enrolledLanguages.find((language) => language.code === languageCode)?.name ||
    languageCode.toUpperCase();

  const languageProgress =
    profile?.enrolledLanguages.find((language) => language.code === languageCode)?.progress ?? 0;

  if (loading) {
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center text-sm text-slate-400">
        {isRTL ? 'بنجهّز شهادتك…' : 'Preparing your certificate…'}
      </Card>
    );
  }

  const back = (
    <Button variant="ghost" size="sm" onClick={() => navigate('/app/languages')}>
      <ArrowLeft size={15} /> {isRTL ? 'رجوع إلى اللغات' : 'Back to languages'}
    </Button>
  );

  // ---- Spark: the completion card, plus the ladder so the goal is visible ----
  if (entitlement?.certificate_tier === 'none') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {back}
        <CompletionCard
          holderName={profile?.name || (isRTL ? 'متعلّم LingoVers' : 'LingoVers learner')}
          languageName={languageName}
          level={profile?.enrolledLanguages.find((language) => language.code === languageCode)?.level || 'A0'}
          progress={languageProgress}
          threshold={threshold}
          isRTL={isRTL}
        />

        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Lock size={16} className="text-amber-300" />
            {isRTL ? 'بطاقة الإنجاز دي داخل التطبيق' : 'This completion card lives inside the app'}
          </div>
          <p className="text-sm leading-6 text-slate-300">
            {isRTL
              ? 'الباقة المجانية بتديك بطاقة إنجاز بتتحفظ في حسابك، لكن مفيش ملف تنزّله أو حد يقدر يتحقق منه من بره.'
              : 'The free plan gives you a completion card saved to your account, but no file to download and nothing a third party can check.'}
          </p>
          <ul className="space-y-1.5 text-[13px] text-slate-300">
            <li className="flex items-center gap-2">
              <Award size={14} className="text-sky-300" />
              {isRTL ? 'Flow: شهادة إتمام تقدر تنزّلها وتوريها.' : 'Flow: a completion certificate you can download and show.'}
            </li>
            <li className="flex items-center gap-2">
              <BadgeCheck size={14} className="text-emerald-300" />
              {isRTL
                ? 'Fluent: شهادة قابلة للتحقق، أي حد يفتح صفحة الفحص ويتأكد منها.'
                : 'Fluent: a verifiable certificate anyone can check on its public page.'}
            </li>
          </ul>
          <Button size="sm" onClick={() => navigate('/pricing')}>
            <Sparkles size={14} /> {isRTL ? 'شوف الباقات' : 'See plans'}
          </Button>
        </Card>
      </div>
    );
  }

  // ---- A plan refusal from the server, shown as an upgrade card ----
  if (planGate) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {back}
        <Card className="space-y-3 border-amber-400/30 p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
            <Lock size={16} />
            {isRTL ? 'الشهادة محتاجة باقة أعلى' : 'A higher plan includes this certificate'}
          </div>
          <p className="text-sm leading-6 text-white">{planGate.message}</p>
          <p className="text-[13px] leading-6 text-slate-300">
            {isRTL
              ? 'باقة Flow بتدي شهادة إتمام تنزّلها، وFluent بتدي شهادة قابلة للتحقق بصفحة فحص عامة.'
              : 'Flow gives you a downloadable completion certificate; Fluent gives the verifiable one with a public check page.'}
          </p>
          <Button size="sm" onClick={() => navigate('/pricing')}>
            <Sparkles size={14} /> {isRTL ? 'شوف الباقات' : 'See plans'}
          </Button>
        </Card>
      </div>
    );
  }

  // ---- Not at the threshold yet ----
  if (blocked) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {back}
        <Card className="space-y-4 p-6">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-violet-300">
            <Award size={16} /> {isRTL ? 'الشهادة' : 'Certificate'}
          </div>
          <p className="text-white">
            {isRTL
              ? <>أكمل <Num>{blocked.threshold}%</Num> من هذه اللغة للحصول على شهادتها.</>
              : <>Reach <Num>{blocked.threshold}%</Num> in this language to earn its certificate.</>}
          </p>
          <ProgressBar value={blocked.progress} />
          <div className="text-sm text-slate-400">
            <Num>{blocked.progress}% / {blocked.threshold}%</Num>
          </div>
          {breakdown && (
            <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-slate-400">
              <p className="text-slate-300">
                {isRTL
                  ? 'التقدم يقيس مستواك الحالي: وحداته وقصص اللغة وحلقات الاستماع معاً — الوحدة 20، القصة 20، الحلقة 15.'
                  : "Progress measures the level you are working through: its units plus the language's stories and podcasts, weighted 20 / 20 / 15."}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: isRTL ? 'الوحدات' : 'Units', track: breakdown.tracks.units },
                  { label: isRTL ? 'القصص' : 'Stories', track: breakdown.tracks.stories },
                  { label: isRTL ? 'الاستماع' : 'Podcasts', track: breakdown.tracks.podcasts },
                ].map((row) => (
                  <div key={row.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-center">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{row.label}</div>
                    <div className="mt-0.5 font-bold text-white">
                      <Num>{row.track.done} / {row.track.total}</Num>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {back}
        <Card className="p-6 text-sm text-rose-300">{error || (isRTL ? 'الشهادة غير متاحة دلوقتي.' : 'Certificate unavailable.')}</Card>
      </div>
    );
  }

  const display = certificate.display;
  const dir = display.dir;
  const verifiable = Boolean(certificate.verification_url);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        {back}
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer size={15} /> {isRTL ? 'طباعة' : 'Print'}
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              const url = certificatePdfUrl(certificate.certificate_id);
              if (verifiable) {
                window.open(url, '_blank', 'noopener,noreferrer');
                return;
              }
              const { data } = await supabase.auth.getSession();
              const token = data.session?.access_token;
              const resp = await fetch(url, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              });
              if (!resp.ok) return;
              const blob = await resp.blob();
              const objUrl = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = objUrl;
              a.download = `LingoVerse-${certificate.certificate_id}.pdf`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
            }}
          >
            <Download size={15} /> {isRTL ? 'تحميل PDF' : 'Download PDF'}
          </Button>
        </div>
      </div>

      {!verifiable && (
        <Card className="no-print flex flex-wrap items-center justify-between gap-3 border-sky-400/25 p-4">
          <div className="flex items-center gap-2 text-[13px] text-sky-100">
            <Award size={15} />
            {isRTL
              ? 'الشهادة دي شهادة إتمام كاملة تقدر تنزّلها وتوريها. التحقق العلني من أي حد متاح من باقة Fluent.'
              : 'This is a full completion certificate you can download and show. Public verification by a third party starts at Fluent.'}
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate('/pricing')}>
            {isRTL ? 'الترقية للتحقق' : 'Upgrade to verifiable'}
          </Button>
        </Card>
      )}

      <div
        dir={dir}
        className="certificate-sheet rounded-3xl border-2 border-violet-600/70 bg-white p-8 text-slate-900 shadow-2xl sm:p-12"
      >
        <div className="rounded-2xl border border-amber-500/60 p-6 sm:p-10">
          <div className="flex justify-center">
            <CertificateSeal label={certificate.language_name} />
          </div>

          <h1 className="mt-6 text-center text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{display.title}</h1>
          <p className="mt-1 text-center text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">{display.subtitle}</p>

          <div className="mx-auto mt-6 h-px w-48 bg-amber-500/70" />

          <div className="mt-6 text-center text-3xl font-bold text-slate-900 sm:text-4xl">{certificate.holder_name}</div>
          <p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-slate-600">{display.body}</p>

          <dl className="mx-auto mt-8 grid max-w-2xl grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3 text-center">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{display.labels.language}</dt>
              <dd className="mt-0.5 font-bold text-slate-900">{certificate.language_name}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{display.labels.level}</dt>
              <dd className="mt-0.5 font-bold text-slate-900">{certificate.level}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{display.labels.issued}</dt>
              <dd className="mt-0.5 font-bold text-slate-900" dir="ltr">
                {new Date(certificate.issued_at).toISOString().slice(0, 10)}
              </dd>
            </div>
          </dl>

          <div className="mx-auto mt-6 max-w-2xl space-y-1 text-center text-xs text-slate-500">
            <div>
              {display.labels.id}: <span dir="ltr" className="font-mono font-semibold text-slate-700">{certificate.certificate_id}</span>
            </div>
            {verifiable ? (
              <div>
                {display.labels.verify}:{' '}
                <Link to={`/verify/${certificate.certificate_id}`} className="font-semibold text-violet-700 underline" dir="ltr">
                  {certificate.verification_url}
                </Link>
              </div>
            ) : (
              <div>{isRTL ? 'شهادة إتمام شخصية — غير منشورة للتحقق العلني.' : 'A personal completion certificate — not published for public verification.'}</div>
            )}
          </div>

          <div className="mt-10 flex flex-col items-center gap-2">
            <SignaturePlaceholder />
            <div className="h-px w-52 bg-slate-300" />
            <div className="text-sm font-bold text-slate-900">LingoVerse</div>
            <div className="text-xs text-slate-500">{display.issuer_line}</div>
          </div>
        </div>
      </div>

      {profile && profile.active_language !== certificate.language_code && (
        <p className="no-print text-center text-xs text-slate-500">
          {isRTL
            ? 'هذه الشهادة خاصة باللغة المذكورة أعلاه، ولها تقدّمها المستقل.'
            : 'This certificate belongs to the language named on it, with its own progress.'}
        </p>
      )}
    </div>
  );
}

/**
 * The Spark state: a real card with the learner's name, language, level and
 * progress, shown whether or not he has reached the threshold, so the goal is
 * visible from the first day instead of appearing as a refusal at 80%.
 */
function CompletionCard({
  holderName,
  languageName,
  level,
  progress,
  threshold,
  isRTL,
}: {
  holderName: string;
  languageName: string;
  level: string;
  progress: number;
  threshold: number;
  isRTL: boolean;
}) {
  const reached = progress >= threshold;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-violet-500/40 bg-gradient-to-br from-[#1a1330] via-[#141022] to-[#0d0b16] p-6 shadow-[0_0_60px_-20px_rgba(139,92,246,0.6)] sm:p-8">
      <div className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-10 size-56 rounded-full bg-fuchsia-500/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/15 px-2.5 py-1 text-[11px] font-semibold text-violet-100">
          <Award size={12} /> {isRTL ? 'بطاقة إنجاز' : 'Completion card'}
        </span>
        <span className="text-[11px] text-slate-400">LingoVerse</span>
      </div>

      <p className="relative mt-6 text-[11px] uppercase tracking-[0.18em] text-violet-300/80">
        {isRTL ? 'إنجاز في' : 'Progress in'}
      </p>
      <h2 className="relative mt-1 text-2xl font-bold text-white">{languageName}</h2>
      <p className="relative mt-1 text-sm text-slate-300">
        {holderName} · {level}
      </p>

      <div className="relative mt-6">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>{isRTL ? 'التقدم في اللغة' : 'Language progress'}</span>
          <span className="tabular-nums">
            {progress}% / {threshold}%
          </span>
        </div>
        <ProgressBar value={progress} />
        <p className="mt-2 text-[12px] text-slate-400">
          {reached
            ? isRTL
              ? 'وصلت لنسبة الشهادة. الباقة المجانية بتسجّل بطاقة الإنجاز دي في حسابك.'
              : 'You have reached the certificate threshold. The free plan records this card in your account.'
            : isRTL
            ? `فاضل ${Math.max(0, threshold - progress)}% وتوصل لنسبة الشهادة.`
            : `${Math.max(0, threshold - progress)}% to go until the certificate threshold.`}
        </p>
      </div>
    </div>
  );
}
