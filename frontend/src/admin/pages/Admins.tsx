import { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { adminApi } from '../api';
import type { AdminIdentity, AdminRow } from '../types';
import { Badge, Button, EmptyState, Field, Input, Modal, Panel, Spinner, useToast, Toast, cx } from '../ui';

export default function AdminsPage({ identity }: { identity: AdminIdentity }) {
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState<string[]>(['users.read']);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const catalogue = identity.catalogue || [];

  const load = async () => {
    setLoading(true);
    try {
      setRows(await adminApi.admins());
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'تعذر تحميل الأدمنز.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setEmail('');
    setPermissions(['users.read']);
    setOpen(true);
  };

  const openEdit = (row: AdminRow) => {
    setEditing(row);
    setEmail(row.email || '');
    setPermissions(row.permissions || []);
    setOpen(true);
  };

  const toggle = (key: string) => {
    setPermissions((current) => (current.includes(key) ? current.filter((p) => p !== key) : [...current, key]));
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateAdmin(editing.user_id, permissions, true);
        toast.success('تم تحديث صلاحيات الأدمن.');
      } else {
        await adminApi.createAdmin(email.trim(), permissions);
        toast.success('تمت إضافة الأدمن.');
      }
      setOpen(false);
      await load();
    } catch (e: any) {
      toast.error(e?.message || 'تعذر حفظ التعديل.');
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (row: AdminRow) => {
    if (!window.confirm(`تلغي صلاحيات ${row.email}؟ الحساب هيفضل موجود بس مش هيدخل اللوحة.`)) return;
    try {
      await adminApi.revokeAdmin(row.user_id, 'من لوحة التحكم');
      toast.success('تم إلغاء الأدمن.');
      await load();
    } catch (e: any) {
      toast.error(e?.message || 'تعذر إلغاء الأدمن.');
    }
  };

  return (
    <div className="space-y-4">
      <Panel
        title="الأدمنز"
        subtitle="أنت المالك، ودول الأدمنز اللي بيساعدوك — كل واحد بصلاحيات محددة"
        action={<Button variant="primary" size="sm" onClick={openCreate}><UserPlus className="size-3.5" /> أدمن جديد</Button>}
        bodyClassName="p-0 sm:p-0"
      >
        {loading ? (
          <Spinner />
        ) : error ? (
          <EmptyState title="مش قادرين نحمّل القائمة" hint={error} />
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {rows.map((row) => (
              <li key={row.user_id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-white">
                    {row.name || row.email}
                    {row.role === 'root' && (
                      <Badge className="border-emerald-400/30 bg-emerald-500/15 text-emerald-200">
                        <ShieldCheck className="size-3" /> مالك
                      </Badge>
                    )}
                    {!row.is_active && <Badge className="border-rose-400/30 bg-rose-500/15 text-rose-200">ملغي</Badge>}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">{row.email}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {row.role === 'root' ? (
                      <Badge>كل الصلاحيات</Badge>
                    ) : (
                      (row.permissions || []).map((permission) => <Badge key={permission}>{permission}</Badge>)
                    )}
                  </div>
                </div>
                {row.role !== 'root' && (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" onClick={() => openEdit(row)}>تعديل</Button>
                    {row.is_active && <Button size="sm" variant="danger" onClick={() => revoke(row)}>إلغاء</Button>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="px-1 text-[11px] leading-5 text-slate-500">
        الأدمن بيدخل لوحة التحكم بنفس بيانات حسابه في الموقع. الصلاحيات بتتغير فوراً، والقاعدة بترفض أي إجراء مش مسموح حتى لو الطلب اتبعت يدوي.
      </p>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'تعديل صلاحيات أدمن' : 'إضافة أدمن جديد'}
        subtitle={editing ? editing.email || '' : 'لازم يكون عنده حساب مسجّل في الموقع الأول'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button variant="primary" loading={saving} onClick={save}>حفظ</Button>
          </div>
        }
      >
        <div className="space-y-4">
          {!editing && (
            <Field label="إيميل الحساب" hint="نفس الإيميل اللي سجّل بيه في الموقع">
              <Input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" dir="ltr" />
            </Field>
          )}

          <div>
            <p className="mb-2 text-[12px] font-medium text-slate-300">الصلاحيات</p>
            <div className="space-y-1.5">
              {catalogue.filter((entry) => entry.key !== 'admins.manage').map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => toggle(entry.key)}
                  className={cx(
                    'flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-right transition',
                    permissions.includes(entry.key)
                      ? 'border-violet-400/40 bg-violet-500/10'
                      : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]',
                  )}
                >
                  <span
                    className={cx(
                      'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px]',
                      permissions.includes(entry.key) ? 'border-violet-400 bg-violet-500 text-white' : 'border-white/20',
                    )}
                  >
                    {permissions.includes(entry.key) ? '✓' : ''}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium text-white">{entry.ar}</span>
                    <span className="block text-[10px] text-slate-500">{entry.key}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">إدارة الأدمنز نفسها للمالك بس، ومش بتتوهب لأدمن.</p>
          </div>
        </div>
      </Modal>

      <Toast toast={toast.toast} onDismiss={toast.dismiss} />
    </div>
  );
}
