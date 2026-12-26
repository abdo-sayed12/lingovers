import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { BRAND_NAME, BRAND_TAGLINE_AR, BRAND_TAGLINE_EN, SUPPORT_EMAIL } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { LingoVerseLogo3D } from '@/components/ui/LingoVerseLogo3D';

export function Footer() {
  const { isRTL } = useI18n();

  return (
    <footer className="border-t border-white/10 bg-[#07050f] text-slate-300">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Link to="/" className="inline-flex items-center">
              <LingoVerseLogo3D size="sm" />
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
              {isRTL ? BRAND_TAGLINE_AR : BRAND_TAGLINE_EN}
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-white"
            >
              <Mail size={13} />
              <span dir="ltr">{SUPPORT_EMAIL}</span>
            </a>
          </div>

          <div>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-200">
              {isRTL ? 'المنصة' : 'Platform'}
            </h2>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/" className="hover:text-white">{isRTL ? 'الرئيسية' : 'Home'}</Link></li>
              <li><Link to="/explore" className="hover:text-white">{isRTL ? 'تصفّح المكتبة مجاناً' : 'Explore Free Library'}</Link></li>
              <li><Link to="/pricing" className="hover:text-white">{isRTL ? 'الباقات والأسعار' : 'Pricing'}</Link></li>
              <li><Link to="/auth" className="hover:text-white">{isRTL ? 'تسجيل الدخول' : 'Sign In'}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{isRTL ? 'تواصل معنا' : 'Contact'}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-200">
              {isRTL ? 'السياسات والقانونية' : 'Legal'}
            </h2>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link to="/privacy" className="hover:text-white">{isRTL ? 'سياسة الخصوصية' : 'Privacy Policy'}</Link></li>
              <li><Link to="/terms" className="hover:text-white">{isRTL ? 'شروط الاستخدام' : 'Terms of Service'}</Link></li>
              <li><Link to="/refund" className="hover:text-white">{isRTL ? 'سياسة الاسترجاع' : 'Refund Policy'}</Link></li>
              <li><Link to="/credits" className="hover:text-white">{isRTL ? 'حقوق الأصوات والتراخيص' : 'Voice & Audio Credits'}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-slate-400">
          © <span dir="ltr">2026</span> {BRAND_NAME} ·{' '}
          {isRTL ? 'تطوير وتصميم ' : 'Created by '}
          <strong className="font-semibold text-slate-200">Abdelrahman El-Sayed</strong>.{' '}
          {isRTL ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
        </div>
      </div>
    </footer>
  );
}
