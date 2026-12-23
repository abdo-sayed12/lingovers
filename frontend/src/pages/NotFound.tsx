import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Home, Search } from 'lucide-react';
import { BRAND_NAME } from '@/config/constants';
import { useI18n } from '@/context/I18nContext';
import { usePageMeta } from '@/lib/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Footer } from '@/components/layout/Footer';

export default function NotFound() {
  const { isRTL } = useI18n();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  usePageMeta({
    title: isRTL ? `الصفحة غير موجودة (404) | ${BRAND_NAME}` : `Page Not Found (404) | ${BRAND_NAME}`,
    description: 'The requested page could not be found on LingoVerse.',
    path: '/404',
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    if (q.includes('pric') || q.includes('سعر') || q.includes('باق')) navigate('/pricing');
    else if (q.includes('contact') || q.includes('تواصل')) navigate('/contact');
    else if (q.includes('priv') || q.includes('خصوص')) navigate('/privacy');
    else if (q.includes('term') || q.includes('شروط')) navigate('/terms');
    else navigate('/app');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090714] text-slate-100">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-16 text-center">
        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-violet-300">
          <Compass size={32} />
        </div>
        <p className="text-sm font-bold tracking-widest text-amber-300" dir="ltr">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
          {isRTL ? 'عذراً، هذه الصفحة غير موجودة' : 'Sorry, this page does not exist'}
        </h1>
        <p className="mt-3 text-sm text-slate-300">
          {isRTL
            ? 'الرابط الذي حاولت فتحه غير صحيح أو تم نقله. استخدم الروابط السريعة أدناه.'
            : 'The URL you entered could not be found. Use the quick links or search below.'}
        </p>

        <form onSubmit={handleSearch} className="mt-6 flex w-full max-w-md gap-2">
          <label htmlFor="notfound-search" className="sr-only">
            {isRTL ? 'ابحث في الموقع' : 'Search site'}
          </label>
          <div className="relative flex-1">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="notfound-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRTL ? 'ابحث (الأسعار، تواصل، التطبيق...)' : 'Search (pricing, contact, app...)'}
              className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pe-3 ps-9 text-sm text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <Button type="submit" size="sm">{isRTL ? 'بحث' : 'Go'}</Button>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/"><Button size="sm"><Home size={14} /> {isRTL ? 'الرئيسية' : 'Home'}</Button></Link>
          <Link to="/app"><Button size="sm" variant="secondary">{isRTL ? 'لوحة التحكم' : 'Dashboard'}</Button></Link>
          <Link to="/pricing"><Button size="sm" variant="secondary">{isRTL ? 'الأسعار' : 'Pricing'}</Button></Link>
          <Link to="/contact"><Button size="sm" variant="ghost">{isRTL ? 'تواصل معنا' : 'Contact'}</Button></Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
