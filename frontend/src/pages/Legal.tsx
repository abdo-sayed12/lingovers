import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, Mail, RotateCcw } from 'lucide-react';
import { BRAND_NAME, SUPPORT_EMAIL } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { sendContactMessage } from '@/lib/api';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';

export function PrivacyPolicy() {
  const { isRTL } = useI18n();
  usePageMeta({
    title: isRTL ? `سياسة الخصوصية | ${BRAND_NAME}` : `Privacy Policy | ${BRAND_NAME}`,
    description: `How ${BRAND_NAME} collects, protects, and lets you export or delete your personal data (GDPR-aligned).`,
    path: '/privacy',
  });

  return (
    <LegalShell title={isRTL ? 'سياسة الخصوصية' : 'Privacy Policy'}>
      <section>
        <h2>{isRTL ? '1. البيانات التي نجمعها' : '1. Data We Collect'}</h2>
        <p>
          {isRTL
            ? 'نجمع فقط البيانات اللازمة لتشغيل حسابك التعليمي: الاسم، البريد الإلكتروني، اللغات المختارة، التقدم في الدروس، ومسودات الكتابة والمحادثات التي تحفظها.'
            : 'We collect only the data necessary to operate your learning account: your name, email address, chosen languages, lesson progress, and saved writing/speaking practice.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '2. كيف نستخدم بياناتك' : '2. How We Use Your Data'}</h2>
        <p>
          {isRTL
            ? 'نستخدم بياناتك لحفظ تقدمك عبر الأجهزة، وتخصيص خطة الدراسة، وتقديم تقييمات الذكاء الاصطناعي. لا نبيع بياناتك لأي طرف ثالث إطلاقاً.'
            : 'We use your data to sync progress across devices, personalize your CEFR study plan, and deliver AI feedback. We never sell your personal data to third parties.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '3. حقوقك (GDPR)' : '3. Your Rights (GDPR)'}</h2>
        <p>
          {isRTL
            ? 'يمكنك في أي وقت تصدير نسخة كاملة من بياناتك أو طلب حذف حسابك نهائياً من صفحة الإعدادات داخل التطبيق، أو بالتواصل معنا على '
            : 'You can export a copy of your data or request permanent account deletion anytime from your in-app Settings page, or by emailing '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-violet-300 underline" dir="ltr">{SUPPORT_EMAIL}</a>.
        </p>
      </section>
    </LegalShell>
  );
}

export function TermsOfService() {
  const { isRTL } = useI18n();
  usePageMeta({
    title: isRTL ? `شروط الاستخدام | ${BRAND_NAME}` : `Terms of Service | ${BRAND_NAME}`,
    description: `Terms governing fair use, subscriptions, and content ownership on ${BRAND_NAME}.`,
    path: '/terms',
  });

  return (
    <LegalShell title={isRTL ? 'شروط الاستخدام' : 'Terms of Service'}>
      <section>
        <h2>{isRTL ? '1. الاستخدام العادل' : '1. Fair Use'}</h2>
        <p>
          {isRTL
            ? 'حسابك شخصي وغير مخصص لإعادة البيع أو الاستخدام الآلي المفرط. تخضع خطط الذكاء الاصطناعي غير المحدودة لسياسة الاستخدام العادل لمنع إساءة الاستخدام.'
            : 'Your account is for personal learning only and may not be resold or scraped. Unlimited AI plans are subject to reasonable fair-use rate limits.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '2. ملكية المحتوى' : '2. Content Ownership'}</h2>
        <p>
          {isRTL
            ? 'تظل مسوداتك وكتاباتك ملكاً لك. جميع الدروس والقصص وتصميمات المنصة مملوكة لـ LingoVerse.'
            : 'You retain ownership of your own essays and drafts. All platform lessons, stories, and software remain the intellectual property of LingoVerse.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '3. إنهاء الحساب' : '3. Account Termination'}</h2>
        <p>
          {isRTL
            ? 'يمكنك إلغاء اشتراكك أو حذف حسابك في أي وقت. نحتفظ بحق تعليق الحسابات التي تنتهك شروط الاستخدام.'
            : 'You may cancel your subscription or delete your account at any time. We reserve the right to suspend accounts that abuse platform security or terms.'}
        </p>
      </section>
    </LegalShell>
  );
}

export function RefundPolicy() {
  const { isRTL } = useI18n();
  usePageMeta({
    title: isRTL ? `سياسة الاسترجاع | ${BRAND_NAME}` : `Refund Policy | ${BRAND_NAME}`,
    description: `Transparent 7-day refund policy and subscription cancellation terms for ${BRAND_NAME}.`,
    path: '/refund',
  });

  return (
    <LegalShell title={isRTL ? 'سياسة الاسترجاع' : 'Refund Policy'}>
      <section>
        <h2>{isRTL ? '1. استرجاع كامل خلال 7 أيام' : '1. 7-Day Full Refund Window'}</h2>
        <p>
          {isRTL
            ? 'نوفر استرجاعاً كاملاً خلال 7 أيام من تاريخ الاشتراك الأول إذا لم تكن راضياً عن المنصة، باستثناء الاشتراكات التي استهلكت حصة كبيرة من طلبات الذكاء الاصطناعي.'
            : 'We offer a full refund within 7 days of your first paid subscription if you are not satisfied, excluding accounts with heavy AI quota consumption.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '2. الإلغاء في أي وقت' : '2. Cancel Anytime'}</h2>
        <p>
          {isRTL
            ? 'يمكنك إلغاء التجديد التلقائي في أي وقت وستستمر في استخدام الميزات المدفوعة حتى نهاية فترة الفوترة الحالية.'
            : 'You can cancel auto-renewal at any time and keep paid access until the end of your current billing period.'}
        </p>
      </section>
      <section>
        <h2>{isRTL ? '3. كيفية طلب الاسترجاع' : '3. How to Request a Refund'}</h2>
        <p>
          {isRTL ? 'راسلنا على ' : 'Email us at '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-violet-300 underline" dir="ltr">{SUPPORT_EMAIL}</a>
          {isRTL ? ' مع بريد حسابك وسنرد خلال يومي عمل.' : ' with your account email and we will respond within 2 business days.'}
        </p>
      </section>
    </LegalShell>
  );
}

export function ContactPage() {
  const { isRTL } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Hidden honeypot field
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  usePageMeta({
    title: isRTL ? `تواصل معنا | ${BRAND_NAME}` : `Contact Us | ${BRAND_NAME}`,
    description: `Reach the ${BRAND_NAME} support team for billing, account, or learning questions.`,
    path: '/contact',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        website,
      });
      setSubmitted(true);
    } catch (err: any) {
      // Keep user's typed text on failure and show clear Arabic error with retry
      setError(
        err?.message ||
          'حصلت مشكلة أثناء إرسال رسالتك. جرب تاني، ولو استمرت كلمنا مباشرة على support@lingoverse.app.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LegalShell title={isRTL ? 'تواصل معنا' : 'Contact Us'}>
      <p className="text-sm text-slate-300">
        {isRTL ? 'يمكنك مراسلتنا مباشرة على: ' : 'Email our support team directly at: '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex items-center gap-1 font-semibold text-violet-300 underline" dir="ltr">
          <Mail size={14} /> {SUPPORT_EMAIL}
        </a>
      </p>

      {submitted ? (
        <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-200">
          <CheckCircle2 size={18} />
          <span>{isRTL ? 'تم استلام رسالتك بنجاح! سنرد عليك قريباً.' : 'Message received! Our team will reply shortly.'}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="space-y-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-sm text-rose-200">
              <div>{error}</div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-500/30"
              >
                <RotateCcw size={13} /> إعادة المحاولة
              </button>
            </div>
          )}

          {/* Hidden honeypot field for bot protection */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="contact-name" className="mb-1 block text-xs font-semibold text-slate-200">
              {isRTL ? 'الاسم' : 'Name'}
            </label>
            <input
              id="contact-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="mb-1 block text-xs font-semibold text-slate-200">
              {isRTL ? 'البريد الإلكتروني' : 'Email'}
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="contact-subject" className="mb-1 block text-xs font-semibold text-slate-200">
              {isRTL ? 'عنوان الرسالة' : 'Subject'}
            </label>
            <input
              id="contact-subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isRTL ? 'مثال: استفسار عن الباقات أو الحساب' : 'e.g. Question about plans or account'}
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="contact-msg" className="mb-1 block text-xs font-semibold text-slate-200">
              {isRTL ? 'رسالتك' : 'Message'}
            </label>
            <textarea
              id="contact-msg"
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                {isRTL ? 'جاري الإرسال...' : 'Sending...'}
              </>
            ) : isRTL ? (
              'إرسال الرسالة'
            ) : (
              'Send Message'
            )}
          </Button>
        </form>
      )}
    </LegalShell>
  );
}

function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { isRTL } = useI18n();
  return (
    <div className="flex min-h-screen flex-col bg-[#090714] text-slate-100">
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white">
          <ArrowLeft size={16} /> {isRTL ? 'العودة للرئيسية' : 'Back to Home'}
        </Link>
        <div className="glass-panel rounded-3xl p-8 space-y-6 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-slate-300">
          <h1 className="text-3xl font-extrabold text-white">{title}</h1>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
