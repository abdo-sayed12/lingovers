import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { adminApi, METHOD_LABEL, STATUS_LABEL, formatDateTime, formatMoney } from '../api';
import type { PaymentsResponse } from '../types';
import { Badge, Button, DataTable, EmptyState, Input, Panel, Select, Spinner, Td, Th } from '../ui';

const PAGE_SIZE = 25;

const STATUS_TONE: Record<string, string> = {
  pending: 'border-amber-400/30 bg-amber-500/15 text-amber-200',
  confirmed: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200',
  failed: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
  refunded: 'border-slate-400/30 bg-white/[0.06] text-slate-300',
};

export default function PaymentsPage() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const result = await adminApi.payments({ query, status: status || null, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
        if (!active) return;
        setData(result);
        setError(null);
      } catch (e: any) {
        if (active) setError(e?.message || 'تعذر تحميل المدفوعات.');
      } finally {
        if (active) setLoading(false);
      }
    }, query ? 280 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, status, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-4">
      <Panel
        title="المدفوعات"
        subtitle="كل تحويل اتسجل، مؤكد أو في انتظار المراجعة"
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
                placeholder="ابحث بالإيميل أو رقم العملية"
                className="w-full pr-9 sm:w-64"
              />
            </div>
            <Select
              value={status}
              onChange={(event) => {
                setPage(0);
                setStatus(event.target.value);
              }}
              className="sm:w-40"
            >
              <option value="">كل الحالات</option>
              <option value="pending">في انتظار المراجعة</option>
              <option value="confirmed">مؤكد</option>
              <option value="failed">فشل</option>
              <option value="refunded">مسترد</option>
            </Select>
          </div>
        }
        bodyClassName="p-0 sm:p-0"
      >
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <EmptyState title="مش قادرين نحمّل المدفوعات" hint={error} />
        ) : !data?.rows.length ? (
          <EmptyState
            title="مفيش مدفوعات بالفلتر ده"
            hint="التحويلات اللي المستخدمين بيبعتوها من صفحة الأسعار بتظهر هنا كـ«في انتظار المراجعة»."
          />
        ) : (
          <DataTable
            head={
              <>
                <Th>المستخدم</Th>
                <Th>المبلغ</Th>
                <Th>الطريقة</Th>
                <Th>المرجع</Th>
                <Th>الحالة</Th>
                <Th>التاريخ</Th>
                <Th />
              </>
            }
          >
            {data.rows.map((row) => (
              <tr key={row.id} className="transition hover:bg-white/[0.025]">
                <Td>
                  <p className="font-medium text-white">{row.name || 'بدون اسم'}</p>
                  <p className="text-[11px] text-slate-400">{row.email}</p>
                </Td>
                <Td className="tabular-nums">{formatMoney(row.amount, row.currency)}</Td>
                <Td className="text-[11px]">{METHOD_LABEL[row.method] || row.method}</Td>
                <Td dir="ltr" className="text-right font-mono text-[11px] text-slate-300">{row.reference || '—'}</Td>
                <Td>
                  <Badge className={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status] || row.status}</Badge>
                </Td>
                <Td className="text-[11px] text-slate-400">{formatDateTime(row.created_at)}</Td>
                <Td>
                  <Link to={`/admin/users/${row.user_id}`}>
                    <Button size="sm" variant="ghost">المستخدم</Button>
                  </Link>
                </Td>
              </tr>
            ))}
          </DataTable>
        )}

        {data && data.total > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
            <span className="text-[11px] text-slate-400">صفحة {page + 1} من {pages}</span>
            <div className="flex gap-2">
              <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>السابق</Button>
              <Button size="sm" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>التالي</Button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
