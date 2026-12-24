import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, formatDateTime } from '../api';
import type { AuditResponse } from '../types';
import { Badge, Button, DataTable, EmptyState, Input, Panel, Spinner, Td, Th } from '../ui';

const PAGE_SIZE = 50;

const ACTION_LABEL: Record<string, string> = {
  'subscription.activated': 'تفعيل باقة',
  'subscription.extended': 'تمديد باقة',
  'subscription.canceled': 'إلغاء باقة',
  'payment.recorded': 'تسجيل دفعة',
  'user.updated': 'تعديل بيانات مستخدم',
  'admin.created': 'إضافة أدمن',
  'admin.updated': 'تعديل صلاحيات أدمن',
  'admin.revoked': 'إلغاء أدمن',
  'admin.root_claimed': 'تفعيل ملكية الموقع',
  'admin.root_seeded': 'تفعيل ملكية الموقع',
};

export default function AuditPage() {
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const result = await adminApi.audit({ actor, action, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
        if (!active) return;
        setData(result);
        setError(null);
      } catch (e: any) {
        if (active) setError(e?.message || 'تعذر تحميل السجل.');
      } finally {
        if (active) setLoading(false);
      }
    }, actor || action ? 280 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [actor, action, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-4">
      <Panel
        title="سجل العمليات"
        subtitle="كل حركة عملها أدمن، ومين عملها وامتى — السجل ده مش بيتعدّل ولا بيتمسح"
        action={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Input
              value={actor}
              onChange={(event) => {
                setPage(0);
                setActor(event.target.value);
              }}
              placeholder="إيميل الأدمن"
              className="sm:w-52"
            />
            <Input
              value={action}
              onChange={(event) => {
                setPage(0);
                setAction(event.target.value);
              }}
              placeholder="نوع العملية"
              className="sm:w-44"
            />
          </div>
        }
        bodyClassName="p-0 sm:p-0"
      >
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <EmptyState title="مش قادرين نحمّل السجل" hint={error} />
        ) : !data?.rows.length ? (
          <EmptyState title="السجل فاضي" hint="أول ما يتم تفعيل باقة أو تعديل بيانات، العملية هتظهر هنا." />
        ) : (
          <DataTable
            head={
              <>
                <Th>العملية</Th>
                <Th>الأدمن</Th>
                <Th>الهدف</Th>
                <Th>التفاصيل</Th>
                <Th>الوقت</Th>
              </>
            }
          >
            {data.rows.map((row) => (
              <tr key={row.id} className="align-top transition hover:bg-white/[0.025]">
                <Td>
                  <span className="font-medium text-white">{ACTION_LABEL[row.action] || row.action}</span>
                </Td>
                <Td>
                  <p className="text-[12px] text-slate-200">{row.actor_email || '—'}</p>
                  <p className="text-[10px] text-slate-500">{row.actor_role === 'root' ? 'مالك' : 'أدمن'}</p>
                </Td>
                <Td>
                  {row.target_type === 'user' && row.target_id ? (
                    <Link to={`/admin/users/${row.target_id}`} className="text-[11px] text-violet-200 hover:underline">
                      المستخدم
                    </Link>
                  ) : (
                    <span className="text-[11px] text-slate-400">{row.target_type || '—'}</span>
                  )}
                </Td>
                <Td className="max-w-[260px] whitespace-normal">
                  <code className="line-clamp-2 break-all text-[10px] leading-4 text-slate-400">
                    {JSON.stringify(row.detail)}
                  </code>
                </Td>
                <Td className="text-[11px] text-slate-400">{formatDateTime(row.created_at)}</Td>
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

      <p className="px-1 text-[11px] text-slate-500">
        السجل محفوظ في قاعدة البيانات ومفيش صلاحية تعديل أو حذف عليه من المتصفح، حتى من حساب المالك.
      </p>
    </div>
  );
}
