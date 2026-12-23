import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { BRAND_NAME } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { supabase } from '@/lib/supabase';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';

export default function ResetPassword() {
  const { isRTL } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  usePageMeta({
    title: isRTL ? `تعيين كلمة مرور جديدة | ${BRAND_NAME}` : `Reset Password | ${BRAND_NAME}`,
    description: 'Set a new password for your LingoVerse account.',
    path: '/reset-password',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(isRTL ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' : 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError(isRTL ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) throw updateErr;
      setDone(true);
      setTimeout(() => navigate('/auth', { replace: true }), 1800);
    } catch (err: any) {
      setError(err?.message || (isRTL ? 'تعذر تحديث كلمة المرور. اطلب رابطاً جديداً.' : 'Could not update password. Request a fresh reset link.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090714] text-slate-100">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-12">
        <div className="glass-panel rounded-3xl p-8">
          <h1 className="text-2xl font-extrabold text-white">
            {isRTL ? 'تعيين كلمة مرور جديدة' : 'Choose a new password'}
          </h1>

          {done ? (
            <div className="mt-6 flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-200">
              <CheckCircle2 size={18} />
              <span>{isRTL ? 'تم تحديث كلمة المرور بنجاح! جاري تحويلك...' : 'Password updated! Redirecting to Sign In...'}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                  {isRTL ? 'كلمة المرور الجديدة' : 'New Password'}
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="new-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-10 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold text-slate-200">
                  {isRTL ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-10 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" disabled={submitting} className="w-full py-3">
                {submitting ? '...' : isRTL ? 'حفظ كلمة المرور' : 'Update Password'}
              </Button>
              <Link to="/auth" className="block text-center text-xs text-slate-400 hover:text-white">
                {isRTL ? 'العودة لتسجيل الدخول' : 'Return to Sign In'}
              </Link>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
