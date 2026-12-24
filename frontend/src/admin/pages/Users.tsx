import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { adminApi, PLAN_LABEL, PLAN_TONE, formatDate, formatMoney } from '../api';
import type { PlanTier, UserListResponse } from '../types';
import { Badge, Button, DataTable, EmptyState, Input, Panel, Select, Spinner, Td, Th } from '../ui';

const PAGE_SIZE = 25;

export default function UsersPage({ can }: { can: (permission: string | null) => boolean }) {
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<UserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const result = await adminApi.users({ query, plan: plan || null, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
        if (!active) return;
        setData(result);
        setError(null);
      } catch (e: any) {
        if (active) setError(e?.message || 'تعذر تحميل المستخدمين.');
      } finally {
        if (active) setLoading(false);
      }
    }, query ? 280 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, plan, page]);

  const pages = useMemo(() => (data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1), [data]);

  return (
    <div className="space-y-4">
      <Panel
        title="المستخدمون"
        subtitle={data ? `${data.total.toLocaleString('en-US')} حساب مسجّل` : 'كل اللي سجّلوا في الموقع'}
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
              <Input
                value={query}
                onChange={(event) => {
                  setPage(0);
                  setQuery(event.target.value);
                }}
                placeholder="ابحث بالإيميل أو الاسم أو الموبايل"
                className="w-full pr-9 sm:w-72"
              />
            </div>
            <Select
              value={plan}
              onChange={(event) => {
                setPage(0);
                setPlan(event.target.value);
              }}
              className="sm:w-40"
            >
              <option value="">كل الباقات</option>
              <option value="spark">Spark</option>
              <option value="flow">Flow</option>
              <option value="fluent">Fluent</option>
              <option value="guardian">Guardian</option>
            </Select>
          </div>
        }
        bodyClassName="p-0 sm:p-0"
      >
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <EmptyState title="مش قادرين نحمّل القائمة" hint={error} />
        ) : !data?.rows.length ? (
          <EmptyState title="مفيش نتايج" hint="جرّب كلمة بحث تانية أو غيّر فلتر الباقة." />
        ) : (
          <DataTable
            head={
              <>
                <Th>المستخدم</Th>
                <Th>الباقة</Th>
                <Th>اللغات</Th>
                <Th>XP</Th>
                <Th>مدفوعات</Th>
                <Th>سجّل في</Th>
                <Th />
              </>
            }
          >
            {data.rows.map((row) => (
              <tr key={row.id} className="transition hover:bg-white/[0.025]">
                <Td>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{row.name || 'بدون اسم'}</p>
                    <p className="truncate text-[11px] text-slate-400">{row.email}</p>
                    {row.phone && <p dir="ltr" className="truncate text-right text-[11px] text-slate-500">{row.phone}</p>}
                  </div>
                </Td>
                <Td>
                  <div className="flex flex-col gap-1">
                    <Badge className={PLAN_TONE[(row.effective_plan || row.plan) as PlanTier]}>
                      {PLAN_LABEL[(row.effective_plan || row.plan) as PlanTier]}
                    </Badge>
                    {row.plan !== row.effective_plan && (
                      <span className="text-[10px] text-amber-200/80">المخزّن: {row.plan}</span>
                    )}
                    {row.plan_expires_at && (
                      <span className="text-[10px] text-slate-500">تنتهي {formatDate(row.plan_expires_at)}</span>
                    )}
                  </div>
                </Td>
                <Td className="tabular-nums">{row.languages}</Td>
                <Td className="tabular-nums">{row.xp_total.toLocaleString('en-US')}</Td>
                <Td>
                  <div className="text-[11px] text-slate-300">
                    {row.payments_count} عملية
                    {row.last_payment_at && <p className="text-[10px] text-slate-500">{formatDate(row.last_payment_at)}</p>}
                  </div>
                </Td>
                <Td className="text-[11px] text-slate-400">{formatDate(row.created_at)}</Td>
                <Td>
                  <Link to={`/admin/users/${row.id}`}>
                    <Button size="sm" variant="ghost">تفاصيل</Button>
                  </Link>
                </Td>
              </tr>
            ))}
          </DataTable>
        )}

        {data && data.total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
            <span className="text-[11px] text-slate-400">
              صفحة {page + 1} من {pages}
            </span>
            <div className="flex gap-2">
              <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>السابق</Button>
              <Button size="sm" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>التالي</Button>
            </div>
          </div>
        )}
      </Panel>

      <p className="px-1 text-[11px] leading-5 text-slate-500">
        الحساب بيظهر بالباقة الفعلية بعد حساب الانتهاء. لو الباقة المخزّنة مختلفة، هتلاقي الباقة القديمة مكتوبة تحتها.
      </p>
    </div>
  );
}
