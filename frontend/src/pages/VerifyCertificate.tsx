import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, BadgeCheck, ShieldQuestion } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { Card } from '@/components/ui/Card';
import { CEFRBadge } from '@/components/ui/CEFRBadge';
import { certificatePdfUrl, verifyCertificate, type VerifyResult } from '@/lib/certificates';

/**
 * Public verification. Anyone can open this URL, no account needed. It shows
 * whether a certificate is valid and, if it is, only what is printed on the
 * certificate itself: holder, language, level and issue date.
 */
export default function VerifyCertificate() {
  const { certificateId = '' } = useParams();
  const { isRTL } = useI18n();
  const [result, setResult] = useState<VerifyResult | null>(null);

  useEffect(() => {
    let mounted = true;
    verifyCertificate(certificateId).then((value) => {
      if (mounted) setResult(value);
    });
    return () => {
      mounted = false;
    };
  }, [certificateId]);

  const checking = result === null;

  return (
    <div className="min-h-screen bg-[#0c091a] px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="text-center">
          <Link to="/" className="text-2xl font-black tracking-tight text-white">
            LingoVerse
          </Link>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
            {isRTL ? 'التحقق من شهادة' : 'Certificate verification'}
          </p>
        </div>

        {checking && (
          <Card className="p-8 text-center text-sm text-slate-400">
            {isRTL ? 'جارٍ التحقق…' : 'Checking this certificate…'}
          </Card>
        )}

        {!checking && result.valid && (
          <Card className="space-y-4 p-6">
            <div className="flex items-center gap-2 text-emerald-300">
              <BadgeCheck size={22} />
              <span className="text-lg font-bold">{isRTL ? 'شهادة صحيحة' : 'Valid certificate'}</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {isRTL ? 'اسم صاحب الشهادة' : 'Holder'}
              </div>
              <div className="mt-1 text-xl font-bold text-white">{result.certificate.holder_name}</div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{isRTL ? 'اللغة' : 'Language'}</dt>
                  <dd className="mt-0.5 font-semibold text-white">{result.certificate.language_name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{isRTL ? 'المستوى' : 'Level'}</dt>
                  <dd className="mt-0.5">
                    <CEFRBadge level={result.certificate.level as never} />
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{isRTL ? 'تاريخ الإصدار' : 'Issued'}</dt>
                  <dd className="mt-0.5 font-semibold text-white" dir="ltr">
                    {new Date(result.certificate.issued_at).toISOString().slice(0, 10)}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                {isRTL ? 'رقم الشهادة' : 'Certificate ID'}:{' '}
                <span dir="ltr" className="font-mono text-slate-200">{result.certificate.certificate_id}</span>
              </span>
              <a
                href={certificatePdfUrl(result.certificate.certificate_id)}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-violet-300 underline"
              >
                {isRTL ? 'عرض ملف PDF' : 'Open the PDF'}
              </a>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              {isRTL
                ? 'هذه الشهادة صادرة عن لينغو فيرس لإتمام دورة متوافقة مع الإطار الأوروبي المرجعي (CEFR).'
                : 'Issued by LingoVerse for completing a CEFR-aligned course.'}
            </p>
          </Card>
        )}

        {!checking && !result.valid && (
          <Card className="space-y-3 p-6">
            <div className="flex items-center gap-2 text-amber-300">
              {result.reason === 'unavailable' ? <ShieldQuestion size={22} /> : <AlertTriangle size={22} />}
              <span className="text-lg font-bold">
                {result.reason === 'unavailable'
                  ? isRTL
                    ? 'تعذر التحقق الآن'
                    : 'Could not check right now'
                  : isRTL
                    ? 'شهادة غير صحيحة'
                    : 'Not a valid certificate'}
              </span>
            </div>
            <p className="text-sm text-slate-300">
              {result.reason === 'unavailable'
                ? isRTL
                  ? 'خدمة التحقق لا تستجيب. حاول بعد قليل.'
                  : 'The verification service did not answer. Try again in a moment.'
                : isRTL
                  ? 'لم نجد شهادة بهذا الرقم، أو أن بياناتها لا تطابق التوقيع الرقمي.'
                  : 'No certificate matches this ID, or its details do not match its digital signature.'}
            </p>
            <p className="text-xs text-slate-500">
              {isRTL ? 'الرقم الذي تحققت منه' : 'ID checked'}:{' '}
              <span dir="ltr" className="font-mono text-slate-400">{certificateId}</span>
            </p>
          </Card>
        )}

        <p className="text-center text-[11px] text-slate-500">
          {isRTL ? 'الشهادات صادرة عن لينغو فيرس لدورات متوافقة مع CEFR.' : 'Certificates are issued by LingoVerse for CEFR-aligned courses.'}
        </p>
      </div>
    </div>
  );
}
