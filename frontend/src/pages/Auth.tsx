import { useState, type CSSProperties, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Globe, Lock, Mail, Sparkles, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { UI_LANGUAGES, useI18n } from '@/context/I18nContext';
import { Button } from '@/components/ui/Button';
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

export default function Auth() {
  const { user, signIn, signUp } = useAuth();
  const { lang, setLangCode, t, isRTL } = useI18n();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [learnLanguage, setLearnLanguage] = useState('en');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [sinkholeActive, setSinkholeActive] = useState(false);

  if (user) {
    return <Navigate to="/app" replace />;
  }

  const triggerPasswordSinkhole = (message: string) => {
    setSinkholeActive(true);
    // Clear the wrong password right as the liquid droplet pops
    setTimeout(() => {
      setPassword('');
      setError(message);
    }, 680);
    setTimeout(() => {
      setSinkholeActive(false);
    }, 1250);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        navigate('/app', { replace: true });
      } else {
        if (name.trim().length < 2) {
          throw new Error(isRTL ? 'يرجى إدخال اسمك (حرفين على الأقل).' : 'Please enter your name (at least 2 characters).');
        }
        if (password.length < 6) {
          triggerPasswordSinkhole(isRTL ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' : 'Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        const { needsEmailConfirm } = await signUp(name, email, password, learnLanguage);
        if (needsEmailConfirm) {
          setInfo(
            isRTL
              ? 'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب ثم سجل دخول.'
              : 'Account created! Please check your email inbox to confirm your address, then sign in.',
          );
          setMode('login');
        } else {
          navigate('/app/onboarding', { replace: true });
        }
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (mode === 'login' || msg.toLowerCase().includes('password') || msg.toLowerCase().includes('credentials')) {
        triggerPasswordSinkhole(t('auth.wrongPassword'));
      } else {
        setError(msg || 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#090714] px-4 py-10 flex flex-col justify-center">
      {/* Ambient cosmic orbs */}
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-[120px]" />

      {/* Top sleek 12-language popover */}
      <div className="absolute end-5 top-5 z-20 flex items-center gap-2">
        <LanguagePopover />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 text-lg font-black text-white shadow-lg shadow-violet-500/30">
            LV
          </div>
          <div>
            <div className="text-2xl font-black tracking-tight text-white">
              Ling<span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">overs</span>
            </div>
            <div className="text-[11px] font-medium text-slate-400">Learn 12 Languages · One World</div>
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
                  : 'text-slate-400 hover:text-white'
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
                  : 'text-slate-400 hover:text-white'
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
            <div className="mb-5 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
              <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">{t('auth.fullName')}</label>
                <div className="relative">
                  <User size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isRTL ? 'أحمد محمد' : 'Alex Rivera'}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pe-4 ps-10 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">{t('auth.email')}</label>
              <div className="relative">
                <Mail size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pe-4 ps-10 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </div>
            </div>

            {/* Password field with Signature Liquid Red Line -> Sinkhole Drop -> Burst Animation */}
            <div className="relative pb-5">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">{t('auth.password')}</label>
              <div className="relative">
                <Lock size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pe-11 ps-10 text-sm text-white placeholder:text-slate-500 focus:border-rose-400/70 focus:outline-none ${
                    sinkholeActive ? 'animate-password-vanish' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute end-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Liquid Red Underline + Sinkhole Droplet + Burst Particles */}
              <div className="pointer-events-none relative mt-1 flex h-6 items-start justify-center overflow-visible">
                <div
                  className={`h-[3px] rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-600 shadow-[0_0_12px_rgba(244,63,94,0.75)] transition-all ${
                    sinkholeActive ? 'animate-liquid-pool' : 'w-full opacity-90'
                  }`}
                />
                {sinkholeActive && (
                  <div className="absolute top-3.5 left-1/2 -translate-x-1/2">
                    {BURST_PARTICLES.map((p, i) => (
                      <span
                        key={i}
                        style={{ '--tx': p.tx, '--ty': p.ty } as CSSProperties}
                        className="animate-droplet-burst absolute h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_10px_#f43f5e] opacity-0"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {isRTL ? 'اللغة التي تريد تعلمها أولاً' : 'Language to learn first'}
                </label>
                <div className="relative">
                  <Globe size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={learnLanguage}
                    onChange={(e) => setLearnLanguage(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#15112a] py-3 pe-4 ps-10 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    {UI_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code} className="bg-[#15112a]">
                        {l.flag} {l.name} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <Button type="submit" disabled={submitting || sinkholeActive} className="w-full py-3.5 text-base">
              {submitting ? '...' : mode === 'login' ? t('auth.signIn') : t('auth.createAccount')}
              <ArrowRight size={16} />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
