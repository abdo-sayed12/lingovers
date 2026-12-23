import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { BRAND_NAME } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { toArabicAuthError } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';

export default function ForgotPassword() {
  const { isRTL } = useI18n();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  usePageMeta({
    title: isRTL ? `استعادة كلمة المرور | ${BRAND_NAME}` : `Forgot Password | ${BRAND_NAME}`,
    description: 'Reset your LingoVerse account password securely via email.',
    path: '/forgot-password',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('الإيميل اللي كتبته مش صحيح. راجع الحروف قبل @ وبعدها.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleaned, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetErr) {
        const mapped = toArabicAuthError(resetErr);
        if (mapped.action === 'wait') {
          setCooldownSeconds(mapped.retryAfterSeconds || 60);
          setError(mapped.message);
          return;
        }
      }
      setSent(true);
    } catch (err: unknown) {
      const mapped = toArabicAuthError(err);
      if (mapped.action === 'wait') {
        setCooldownSeconds(mapped.retryAfterSeconds || 60);
        setError(mapped.message);
      } else {
        setSent(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090714] text-slate-100">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
        <Link to="/auth" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white">
          <ArrowLeft size={16} /> {isRTL ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
        </Link>

        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-2xl font-extrabold text-white">
            {isRTL ? 'نسيت كلمة المرور؟' : 'Forgot your password?'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {isRTL
              ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور.'
              : 'Enter your email address and we will send you a secure reset link.'}
          </p>

          {sent ? (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-200">
              <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0" />
              <span>
                {isRTL
                  ? 'إذا كان هذا البريد مسجلاً لدينا، فقد أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الآن.'
                  : 'If an account matches that email, a password reset link has been sent to your inbox.'}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="space-y-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  <div>{error}</div>
                  {cooldownSeconds > 0 && (
                    <div className="font-bold text-amber-200">
                      انتظر <span dir="ltr">{cooldownSeconds}s</span> قبل المحاولة مرة أخرى
                    </div>
                  )}
                </div>
              )}
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-slate-200">
                  {isRTL ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-10 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" disabled={submitting || cooldownSeconds > 0} className="w-full py-3">
                {submitting ? '...' : cooldownSeconds > 0 ? `انتظر (${cooldownSeconds} ثانية)` : isRTL ? 'إرسال رابط الاستعادة' : 'Send Reset Link'}
              </Button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
