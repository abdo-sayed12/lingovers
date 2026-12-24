import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Download, Printer } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { CertificateSeal, SignaturePlaceholder } from '@/components/ui/CertificateArt';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Num } from '@/components/ui/Num';
import { loadLanguageProgress } from '@/lib/learning';
import type { ProgressResult } from '@/lib/progress';
import {
  NotEligibleError,
  certificatePdfUrl,
  issueCertificate,
  type Certificate as CertificateRecord,
} from '@/lib/certificates';

/**
 * The learner's certificate for one language, in that language, printed from
 * the same fields the server renders into the PDF.
 */
export default function Certificate() {
  const { languageCode = 'en' } = useParams();
  const { profile } = useAuth();
  const { isRTL } = useI18n();
  const navigate = useNavigate();

  const [certificate, setCertificate] = useState<CertificateRecord | null>(null);
  const [blocked, setBlocked] = useState<{ progress: number; threshold: number } | null>(null);
  const [breakdown, setBreakdown] = useState<ProgressResult | null>(null);
  const [breakdownFailed, setBreakdownFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setBlocked(null);
    setBreakdownFailed(false);

    issueCertificate(languageCode)
      .then((result) => {
        if (mounted) setCertificate(result);
      })
      .catch((cause: unknown) => {
        if (!mounted) return;
        if (cause instanceof NotEligibleError) {
          setBlocked({ progress: cause.progress, threshold: cause.threshold });
        } else {
          setError(cause instanceof Error ? cause.message : 'Could not open this certificate.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [languageCode]);

  // The breakdown needs the learner's id, which arrives with the profile. Loading
  // it inside the issueCertificate catch meant that when the profile was still
  // null at mount the request was skipped and never retried: the panel stayed
  // empty with no error. It now loads, and retries, whenever the blocked state
  // and the profile are both there.
  useEffect(() => {
    if (!blocked || !profile?.id) return;
    let cancelled = false;
    setBreakdownFailed(false);
    loadLanguageProgress(profile.id, languageCode)
      .then((result) => {
        if (!cancelled) setBreakdown(result);
      })
      .catch((cause: unknown) => {
        console.error('Certificate breakdown failed:', cause);
        if (!cancelled) setBreakdownFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [blocked, profile?.id, languageCode]);

  if (loading) {
    return <Card className="mx-auto max-w-3xl p-8 text-center text-sm text-slate-400">Preparing your certificate…</Card>;
  }

  if (blocked) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/languages')}>
          <ArrowLeft size={15} /> {isRTL ? 'رجوع إلى اللغات' : 'Back to languages'}
        </Button>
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
          {breakdownFailed && !breakdown && (
            <p className="border-t border-white/10 pt-3 text-xs text-amber-200">
              {isRTL
                ? 'تعذر تحميل تفصيل تقدمك الآن (الوحدات والقصص وحلقات الاستماع). حدّث الصفحة بعد قليل لتراه.'
                : "Couldn't load the breakdown of your progress right now (units, stories, podcasts). Refresh in a moment to see it."}
            </p>
          )}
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
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/languages')}>
          <ArrowLeft size={15} /> {isRTL ? 'رجوع إلى اللغات' : 'Back to languages'}
        </Button>
        <Card className="p-6 text-sm text-rose-300">{error || 'Certificate unavailable.'}</Card>
      </div>
    );
  }

  const display = certificate.display;
  const dir = display.dir;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/app/languages')}>
          <ArrowLeft size={15} /> {isRTL ? 'رجوع إلى اللغات' : 'Back to languages'}
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer size={15} /> {isRTL ? 'طباعة' : 'Print'}
          </Button>
          <a href={certificatePdfUrl(certificate.certificate_id)} target="_blank" rel="noreferrer">
            <Button size="sm">
              <Download size={15} /> {isRTL ? 'تحميل PDF' : 'Download PDF'}
            </Button>
          </a>
        </div>
      </div>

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
            <div>
              {display.labels.verify}:{' '}
              <Link to={`/verify/${certificate.certificate_id}`} className="font-semibold text-violet-700 underline" dir="ltr">
                {certificate.verification_url}
              </Link>
            </div>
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
