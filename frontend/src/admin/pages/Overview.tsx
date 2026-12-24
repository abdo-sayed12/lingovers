import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, CalendarClock, Crown, Timer, Users, Wallet } from 'lucide-react';
import { adminApi, PLAN_LABEL, PLAN_TONE, formatDate, formatMoney } from '../api';
import type { Overview as OverviewData } from '../types';
import { Badge, Button, EmptyState, Panel, Spinner, StatCard } from '../ui';

export default function Overview({ can }: { can: (permission: string | null) => boolean }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setData(await adminApi.overview());
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'تعذر تحميل النظرة العامة.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <Spinner label="بيجمع الأرقام..." />;
  if (error) {
    return (
      <Panel title="النظرة العامة">
        <EmptyState title="مش قادرين نحمّل الأرقام" hint={error} action={<Button onClick={load}>حاول تاني</Button>} />
      </Panel>
    );
  }
  if (!data) return null;

  const revenue = data.revenue_month.length
    ? data.revenue_month.map((line) => formatMoney(line.amount, line.currency)).join(' + ')
    : '—';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="إجمالي المستخدمين" value={data.users_total.toLocaleString('en-US')} hint={`${data.users_new_7d} انضموا آخر ٧ أيام`} icon={<Users className="size-4" />} />
        <StatCard label="مشتركين فعلياً" value={data.paying_total.toLocaleString('en-US')} hint={`${data.active_7d} نشط آخر ٧ أيام`} icon={<Crown className="size-4" />} tone="emerald" />
        <StatCard label="إيراد الشهر ده" value={revenue} hint={`${data.pending_payments} تحويل في انتظار المراجعة`} icon={<Wallet className="size-4" />} tone="sky" />
        <StatCard label="طلبات الذكاء الاصطناعي" value={data.ai_requests_today.toLocaleString('en-US')} hint={`${data.audio_minutes_today} دقيقة صوت النهارده`} icon={<Timer className="size-4" />} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="توزيع الباقات" subtitle="حسب الباقة الفعلية بعد انتهاء أي اشتراك" className="lg:col-span-1">
          <ul className="space-y-2.5">
            {data.plans.map((plan) => (
              <li key={plan.id} className="flex items-center justify-between gap-3">
                <Badge className={PLAN_TONE[plan.id]}>{PLAN_LABEL[plan.id]}</Badge>
                <span className="text-sm font-semibold tabular-nums text-white">{data.by_plan[plan.id] || 0}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl bg-white/[0.03] p-2.5 text-[11px] leading-5 text-slate-400">
            المستخدم بيترجع لـ Spark أوتوماتيك أول ما مدة الباقة تخلص، حتى لو محدش فتح اللوحة.
          </p>
        </Panel>

        <Panel
          title="باقات هتنتهي خلال ٧ أيام"
          subtitle="دول اللي محتاجين متابعة عشان يجدّدوا"
          className="lg:col-span-2"
          action={can('users.read') ? <Link to="/admin/users"><Button size="sm" variant="ghost">كل المستخدمين</Button></Link> : null}
        >
          {data.expiring_7d.length === 0 ? (
            <EmptyState title="مفيش باقات قربت تخلص" hint="أي اشتراك هيقرب من نهايته هيظهر هنا." />
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {data.expiring_7d.map((row) => (
                <li key={row.user_id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link to={`/admin/users/${row.user_id}`} className="block truncate text-sm font-medium text-white hover:text-violet-200">
                      {row.name || row.email || row.user_id}
                    </Link>
                    <p className="truncate text-[11px] text-slate-400">{row.email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge className={PLAN_TONE[row.plan]}>{PLAN_LABEL[row.plan]}</Badge>
                    <span className="flex items-center gap-1 text-[11px] text-amber-200">
                      <CalendarClock className="size-3" />
                      {formatDate(row.expires_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="الإيراد المسجّل" subtitle="كل مبلغ مؤكد، مقسّم حسب العملة">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[11px] text-slate-400">الشهر ده</p>
            <p className="mt-1 text-lg font-bold text-white">{revenue}</p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="text-[11px] text-slate-400">الإجمالي من أول يوم</p>
            <p className="mt-1 text-lg font-bold text-white">
              {data.revenue_total.length ? data.revenue_total.map((line) => formatMoney(line.amount, line.currency)).join(' + ') : '—'}
            </p>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Banknote className="size-3" />
          التحويلات اليدوية (فودافون كاش / إنستاباي / فوري) بتتسجل هنا أول ما تأكدها من صفحة المستخدم.
        </p>
      </Panel>
    </div>
  );
}
