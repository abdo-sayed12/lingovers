import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Globe, Lock, Mail, Sparkles, User } from 'lucide-react';
import { BRAND_NAME, LANGUAGES_COUNT } from '@/config/constants';
import { useAuth } from '@/context/AuthContext';
import { UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { toArabicAuthError } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';
import { LanguagePopover } from '@/components/ui/LanguagePopover';

const BURST_PARTICLES = [
  { tx: '-32px', ty: '-22px' },
  { tx: '32px', ty: '-22px' },
  { tx: '-42px', ty: '4px' },
  { tx: '42px', ty: '4px' },
  { tx: '-24px', ty: '24px' },
  { tx: '24px', ty: '24px' },
  { tx: '0px', ty: '-30px' },
  { tx: '0px', ty: '28px' },
];

function getPasswordStrength(pw: string): { score: number; labelEn: string; labelAr: string; color: string; width: string } {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score, labelEn: 'Weak', labelAr: 'ضعيفة', color: 'bg-rose-500', width: 'w-1/3' };
  if (score === 2) return { score, labelEn: 'Fair', labelAr: 'متوسطة', color: 'bg-amber-400', width: 'w-2/3' };
  return { score, labelEn: 'Strong', labelAr: 'قوية', color: 'bg-emerald-400', width: 'w-full' };
}

export default function Auth() {
  const { user, signIn, signUp } = useAuth();
  const { t, isRTL } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/app';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [learnLanguage, setLearnLanguage] = useState('en');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [needsResend, setNeedsResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [sinkholeActive, setSinkholeActive] = useState(false);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  usePageMeta({
    title: mode === 'login'
      ? (isRTL ? `تسجيل الدخول | ${BRAND_NAME}` : `Sign In | ${BRAND_NAME}`)
      : (isRTL ? `إنشاء حساب | ${BRAND_NAME}` : `Create Account | ${BRAND_NAME}`),
    description: `Sign in or create a free ${BRAND_NAME} account to start learning ${LANGUAGES_COUNT} languages.`,
    path: '/auth',
  });

  if (user) {
    return <Navigate to={returnTo.startsWith('/') ? returnTo : '/app'} replace />;
  }

  const strength = getPasswordStrength(password);

  const triggerPasswordSinkhole = (message: string) => {
    setSinkholeActive(true);
    setTimeout(() => {
      setPassword('');
      setError(message);
    }, 680);
    setTimeout(() => {
      setSinkholeActive(false);
    }, 1250);
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || resending || cooldownSeconds > 0) return;
    setResending(true);
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/app` },
      });
      if (resendErr) throw resendErr;
      setError(null);
      setNeedsResend(false);
      setInfo('تم إعادة إرسال رابط التفعيل إلى بريدك الإلكتروني. افحص البريد الوارد أو الرسائل غير المرغوب فيها (Spam).');
    } catch (e: unknown) {
      const mapped = toArabicAuthError(e);
      setError(mapped.message);
      if (mapped.action === 'wait' && mapped.retryAfterSeconds) {
        setCooldownSeconds(mapped.retryAfterSeconds);
      }
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;
    setError(null);
    setInfo(null);
    setNeedsResend(false);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        navigate(returnTo.startsWith('/') ? returnTo : '/app', { replace: true });
      } else {
        if (name.trim().length < 2) {
          setError('من فضلك اكتب اسمك (حرفين على الأقل).');
          setSubmitting(false);
          return;
        }
        if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
          triggerPasswordSinkhole('كلمة المرور لازم 8 حروف على الأقل وفيها حرف كبير ورقم.');
          setSubmitting(false);
          return;
        }
        const { needsEmailConfirm } = await signUp(name, email, password, learnLanguage);
        if (needsEmailConfirm) {
          setInfo('تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب ثم سجّل دخول.');
          setMode('login');
        } else {
          navigate('/app/onboarding', { replace: true });
        }
      }
    } catch (err: unknown) {
      const mapped = toArabicAuthError(err);
      if (mapped.action === 'resend') {
        setNeedsResend(true);
        setError(mapped.message);
      } else if (mapped.action === 'wait') {
        setCooldownSeconds(mapped.retryAfterSeconds || 60);
        setError(mapped.message);
      } else if (mode === 'login') {
        triggerPasswordSinkhole(mapped.message);
      } else {
        setError(mapped.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#090714]">
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-[120px]" />

      <header className="relative z-20 flex items-center justify-end px-5 py-4">
        <LanguagePopover />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-12">
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-lg font-black text-white shadow-lg shadow-violet-500/30">
            LV
          </div>
          <div>
            <div className="text-2xl font-black tracking-tight text-white">
              Lingo<span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">Verse</span>
            </div>
            <div className="text-[11px] font-medium text-slate-300">
              {isRTL ? `تعلّم ${LANGUAGES_COUNT} لغة · عالم واحد` : `Learn ${LANGUAGES_COUNT} Languages · One World`}
            </div>
          </div>
        </Link>

        <div className="glass-panel rounded-3xl p-8">
          <div className="mb-6 flex rounded-2xl border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t('auth.signIn')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-600/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t('auth.createAccount')}
            </button>
          </div>

          <div className="mb-6">
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-violet-400/20 bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-bold text-violet-300">
              <Sparkles size={11} /> SUPABASE CLOUD AUTH
            </div>
            <h1 className="text-2xl font-bold text-white">
              {mode === 'login' ? t('auth.welcomeBack') : t('auth.startJourney')}
            </h1>
          </div>

          {error && (
            <div id="auth-error" role="alert" className="mb-5 space-y-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200">
              <div>{error}</div>
              {cooldownSeconds > 0 && (
                <div className="text-xs font-bold text-amber-200">
                  يمكنك المحاولة مرة أخرى بعد <span dir="ltr">{cooldownSeconds}s</span>
                </div>
              )}
              {needsResend && (
                <button
                  type="button"
                  onClick={() => void handleResendConfirmation()}
                  disabled={resending || cooldownSeconds > 0}
                  className="inline-flex items-center rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
                >
                  {resending ? '...' : cooldownSeconds > 0 ? `انتظر (${cooldownSeconds}s)` : 'إعادة إرسال رابط التفعيل'}
                </button>
              )}
            </div>
          )}

          {info && (
            <div role="status" className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" aria-describedby={error ? 'auth-error' : undefined}>
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-slate-200">{t('auth.fullName')}</label>
                <div className="relative">
                  <User size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isRTL ? 'أحمد محمد' : 'Alex Rivera'}
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-10 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-slate-200">{t('auth.email')}</label>
              <div className="relative">
                <Mail size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-10 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </div>
            </div>

            {/* Password field: hidden meter initially, strength bar while typing, sinkhole animation ONLY on error */}
            <div className="relative">
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-200">{t('auth.password')}</label>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-xs font-semibold text-violet-300 hover:text-white">
                    {isRTL ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-11 ps-10 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none ${
                    sinkholeActive ? 'animate-password-vanish' : ''
                  }`}
                />
                <button
                  type="button"
                  aria-label={showPass ? (isRTL ? 'إخفاء كلمة المرور' : 'Hide password') : (isRTL ? 'إظهار كلمة المرور' : 'Show password')}
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute end-3.5 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Meter (only shown when typing) OR Liquid Red Sinkhole (only on wrong-password error) */}
              {sinkholeActive ? (
                <div className="pointer-events-none relative mt-1 flex h-6 items-start justify-center overflow-visible">
                  <div className="animate-liquid-pool h-[3px] rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-600 shadow-[0_0_12px_rgba(244,63,94,0.75)]" />
                  <div className="absolute top-3.5 left-1/2 -translate-x-1/2">
                    {BURST_PARTICLES.map((p, i) => (
                      <span
                        key={i}
                        style={{ '--tx': p.tx, '--ty': p.ty } as CSSProperties}
                        className="animate-droplet-burst absolute h-2 w-2 rounded-full bg-rose-500 opacity-0 shadow-[0_0_10px_#f43f5e]"
                      />
                    ))}
                  </div>
                </div>
              ) : password.length > 0 ? (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full transition-all duration-300 ${strength.color} ${strength.width}`} />
                  </div>
                  <div className="text-[11px] font-medium text-slate-300">
                    {isRTL ? `قوة كلمة المرور: ${strength.labelAr}` : `Password strength: ${strength.labelEn}`}
                  </div>
                </div>
              ) : null}
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-language" className="mb-1.5 block text-xs font-semibold text-slate-200">
                  {isRTL ? 'اللغة التي تريد تعلمها أولاً' : 'Language to learn first'}
                </label>
                <div className="relative">
                  <Globe size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    id="auth-language"
                    value={learnLanguage}
                    onChange={(e) => setLearnLanguage(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#15112a] py-3 pe-4 ps-10 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    {UI_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code} className="bg-[#15112a]">
                        {l.name} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <Button type="submit" disabled={submitting || sinkholeActive || cooldownSeconds > 0} className="w-full py-3.5 text-base">
              {submitting
                ? '...'
                : cooldownSeconds > 0
                ? `انتظر (${cooldownSeconds} ثانية)`
                : mode === 'login'
                ? t('auth.signIn')
                : t('auth.createAccount')}
              <ArrowRight size={16} />
            </Button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
