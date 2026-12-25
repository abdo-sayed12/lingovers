import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Banknote, CalendarClock, CheckCircle2, Pencil, Sparkles, XCircle } from 'lucide-react';
import {
  adminApi,
  METHOD_LABEL,
  PLAN_LABEL,
  PLAN_TONE,
  STATUS_LABEL,
  daysLeft,
  formatDate,
  formatDateTime,
  formatMoney,
} from '../api';
import type { PaymentRow, PlanTier, UserDetail } from '../types';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Panel,
  Select,
  Spinner,
  Textarea,
  Toast,
  useToast,
} from '../ui';

const PLANS: PlanTier[] = ['flow', 'fluent', 'guardian'];
const METHODS = ['vodafone_cash', 'instapay', 'fawry', 'bank_transfer', 'other'];

export default function UserDetailPage({ can }: { can: (permission: string | null) => boolean }) {
  const { userId = '' } = useParams();
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await adminApi.userDetail(userId));
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'تعذر تحميل بيانات المستخدم.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const profile = detail?.profile;
  const effective = (detail?.effective_plan || profile?.plan || 'spark') as PlanTier;
  const remaining = daysLeft(profile?.plan_expires_at);

  const pendingPayments = useMemo(
    () => (detail?.payments || []).filter((payment) => payment.status === 'pending'),
    [detail],
  );

  const cancel = async () => {
    if (!window.confirm('تلغي باقة المستخدم وترجعه للباقة المجانية؟')) return;
    try {
      await adminApi.cancelPlan(userId, 'إلغاء من اللوحة');
      toast.success('تم إلغاء الباقة ورجع المستخدم لـ Spark.');
      await load();
    } catch (e: any) {
      toast.error(e?.message || 'تعذر إلغاء الباقة.');
    }
  };

  if (loading) return <Spinner label="بيحمّل بيانات المستخدم..." />;
  if (error) {
    return <Panel title="المستخدم"><EmptyState title="مش قادرين نحمّل البيانات" hint={error} action={<Button onClick={load}>حاول تاني</Button>} /></Panel>;
  }
  if (!detail?.found || !profile) {
    return <Panel title="المستخدم"><EmptyState title="المستخدم مش موجود" hint="ممكن الحساب اتحذف." /></Panel>;
  }

  return (
    <div className="space-y-4">
      <Link to="/admin/users" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200">
        <ArrowRight className="size-3.5" />
        كل المستخدمين
      </Link>

      <Panel bodyClassName="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-bold text-white">{profile.name || 'بدون اسم'}</h1>
              <Badge className={PLAN_TONE[effective]}>{PLAN_LABEL[effective]}</Badge>
              {profile.plan !== effective && <Badge className="border-amber-400/30 bg-amber-500/15 text-amber-200">المخزّن: {profile.plan}</Badge>}
            </div>
            <p dir="ltr" className="mt-1 text-right text-sm text-slate-300">{profile.email}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span>سجّل {formatDate(profile.created_at)}</span>
              {profile.phone && <span dir="ltr">{profile.phone}</span>}
              {profile.city && <span>{profile.city}{profile.country ? ` · ${profile.country}` : ''}</span>}
              {profile.plan_expires_at && (
                <span className="flex items-center gap-1 text-amber-200">
                  <CalendarClock className="size-3" />
                  تنتهي {formatDate(profile.plan_expires_at)}
                  {remaining !== null && ` (${remaining} يوم)`}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {can('subscriptions.manage') && (
              <Button variant="primary" onClick={() => setPlanOpen(true)}>
                <Sparkles className="size-4" />
                تفعيل / تمديد باقة
              </Button>
            )}
            {can('users.update') && (
              <Button onClick={() => setContactOpen(true)}>
                <Pencil className="size-4" />
                تعديل البيانات
              </Button>
            )}
            {can('subscriptions.manage') && effective !== 'spark' && (
              <Button variant="danger" onClick={cancel}>
                <XCircle className="size-4" />
                إلغاء الباقة
              </Button>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="الباقة" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="الباقة الحالية" value={PLAN_LABEL[effective]} />
            <Info label="تاريخ الانتهاء" value={profile.plan_expires_at ? formatDateTime(profile.plan_expires_at) : 'بدون انتهاء'} />
            <Info label="المستوى الأقصى" value={detail.plan_row?.max_level || '—'} />
            <Info label="اللغات المسموحة" value={String(detail.plan_row?.max_languages ?? '—')} />
            <Info label="الشهادة" value={detail.plan_row?.certificate_allowed ? 'متاحة' : 'غير متاحة'} />
            <Info label="آخر اشتراك" value={detail.subscription ? `${STATUS_LABEL[detail.subscription.status] || detail.subscription.status} · ${detail.subscription.source}` : '—'} />
          </div>

          {detail.subscription && (
            <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] leading-5 text-slate-400">
              <p>
                {formatMoney(detail.subscription.amount, detail.subscription.currency)} ·{' '}
                {METHOD_LABEL[detail.subscription.method || 'other'] || detail.subscription.method} ·{' '}
                {detail.subscription.reference || 'بدون مرجع'}
              </p>
              <p>من {formatDate(detail.subscription.current_period_start)} إلى {formatDate(detail.subscription.current_period_end)}</p>
            </div>
          )}

          {pendingPayments.length > 0 && (
            <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
              <p className="text-[12px] font-semibold text-amber-100">في {pendingPayments.length} تحويل مستني تأكيدك</p>
              <ul className="mt-1.5 space-y-1 text-[11px] text-amber-100/80">
                {pendingPayments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center gap-2">
                    <span>{formatMoney(payment.amount, payment.currency)}</span>
                    <span>· {METHOD_LABEL[payment.method] || payment.method}</span>
                    <span dir="ltr">· {payment.reference}</span>
                    <span>· {formatDateTime(payment.created_at)}</span>
                  </li>
                ))}
              </ul>
              {can('payments.manage') && (
                <Button size="sm" variant="success" className="mt-2" onClick={() => setPlanOpen(true)}>
                  <CheckCircle2 className="size-3.5" /> أكّد التحويل وفعّل الباقة
                </Button>
              )}
            </div>
          )}
        </Panel>

        <Panel title="النشاط">
          <div className="space-y-2 text-sm">
            <Row label="إجمالي XP" value={(detail.activity?.xp_total || 0).toLocaleString('en-US')} />
            <Row label="XP آخر ٣٠ يوم" value={(detail.activity?.xp_30d || 0).toLocaleString('en-US')} />
            <Row label="كلمات محفوظة" value={String(detail.activity?.vocab_words || 0)} />
            <Row label="طلبات AI الشهر ده" value={String(detail.activity?.ai_used_month || 0)} />
            <Row label="دقائق صوت النهارده" value={(Math.round((detail.activity?.audio_seconds_today || 0) / 6) / 10).toString()} />
            <Row label="آخر نشاط" value={detail.activity?.last_activity ? formatDateTime(detail.activity.last_activity) : '—'} />
            <Row label="أحداث مسجلة" value={String(detail.activity?.events || 0)} />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="اللغات" subtitle={`${detail.languages?.length || 0} لغة مفتوحة`}>
          {!detail.languages?.length ? (
            <EmptyState title="لسه مفتحش أي لغة" />
          ) : (
            <ul className="space-y-2">
              {detail.languages.map((language) => (
                <li key={language.code} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.02] px-3 py-2">
                  <span className="text-sm text-white">{language.code.toUpperCase()}</span>
                  <span className="text-[11px] text-slate-400">
                    {language.level} · {language.progress}% · {language.lessons_completed} وحدة
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="بيانات التسجيل" subtitle="كل اللي اتبعت وقت إنشاء الحساب">
          <div className="space-y-2 text-[12px]">
            <Row label="الاسم" value={profile.name || '—'} />
            <Row label="الإيميل" value={profile.email || '—'} />
            <Row label="الموبايل" value={profile.phone || 'غير مسجل'} />
            <Row label="العنوان" value={profile.address || 'غير مسجل'} />
            <Row label="المدينة" value={profile.city || 'غير مسجل'} />
            <Row label="الدولة" value={profile.country || 'غير مسجل'} />
            <Row label="لغة الواجهة" value={profile.native_language || '—'} />
            <Row label="اللغة النشطة" value={profile.active_language || '—'} />
            <Row label="الهدف" value={profile.learning_goal || '—'} />
            <Row label="أكمل التعريف" value={profile.onboarding_completed ? 'أيوه' : 'لأ'} />
          </div>
          {detail.signup_meta && Object.keys(detail.signup_meta).length > 0 && (
            <pre dir="ltr" className="mt-3 overflow-x-auto rounded-lg bg-black/40 p-2 text-[10px] leading-4 text-slate-400">
              {JSON.stringify(detail.signup_meta, null, 2)}
            </pre>
          )}
        </Panel>
      </div>

      <Panel title="المدفوعات" subtitle={`${detail.payments?.length || 0} عملية`} bodyClassName="p-0 sm:p-0">
        {!detail.payments?.length ? (
          <EmptyState title="مفيش مدفوعات" hint="لما تسجل دفعة أو المستخدم يبعت تحويل، هتظهر هنا." />
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {detail.payments.map((payment: PaymentRow) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                <span className="font-semibold text-white">{formatMoney(payment.amount, payment.currency)}</span>
                <span className="text-slate-300">{METHOD_LABEL[payment.method] || payment.method}</span>
                <span dir="ltr" className="font-mono text-[11px] text-slate-400">{payment.reference || '—'}</span>
                <Badge className={payment.status === 'confirmed' ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200' : payment.status === 'pending' ? 'border-amber-400/30 bg-amber-500/15 text-amber-200' : ''}>
                  {STATUS_LABEL[payment.status] || payment.status}
                </Badge>
                <span className="text-[11px] text-slate-500">{formatDateTime(payment.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="سجل العمليات على الحساب ده" bodyClassName="p-0 sm:p-0">
        {!detail.audit?.length ? (
          <EmptyState title="مفيش عمليات على الحساب ده" />
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {detail.audit.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px]">
                <span className="text-slate-200">{entry.action}</span>
                <span className="text-slate-400">{entry.actor_email}</span>
                <span className="text-slate-500">{formatDateTime(entry.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <PlanModal
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        userId={userId}
        currentPlan={effective}
        pendingPayment={pendingPayments[0]}
        canRecordPayment={can('payments.manage')}
        onDone={async (message) => {
          toast.success(message);
          setPlanOpen(false);
          await load();
        }}
        onError={(message) => toast.error(message)}
      />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        detail={detail}
        onDone={async (message) => {
          toast.success(message);
          setContactOpen(false);
          await load();
        }}
        onError={(message) => toast.error(message)}
      />

      <Toast toast={toast.toast} onDismiss={toast.dismiss} />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/[0.04] pb-1.5">
      <span className="text-[11px] text-slate-400">{label}</span>
      <span className="max-w-[60%] break-words text-right text-[12px] text-slate-100">{value}</span>
    </div>
  );
}

function PlanModal({
  open,
  onClose,
  userId,
  currentPlan,
  pendingPayment,
  canRecordPayment,
  onDone,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  currentPlan: PlanTier;
  pendingPayment?: PaymentRow;
  canRecordPayment: boolean;
  onDone: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const [plan, setPlan] = useState<PlanTier>('flow');
  const [days, setDays] = useState('30');
  const [amount, setAmount] = useState('0');
  const [currency, setCurrency] = useState('EGP');
  const [method, setMethod] = useState('vodafone_cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlan(currentPlan === 'spark' ? 'flow' : currentPlan);
    setDays('30');
    setAmount(pendingPayment ? String(pendingPayment.amount) : '0');
    setCurrency(pendingPayment?.currency || 'EGP');
    setMethod(pendingPayment?.method || 'vodafone_cash');
    setReference(pendingPayment?.reference || '');
    setNote('');
  }, [open, currentPlan, pendingPayment]);

  const submit = async (mode: 'activate' | 'extend' | 'payment') => {
    setSaving(true);
    try {
      const numericDays = Math.max(1, Number(days) || 30);
      const numericAmount = Number(amount) || 0;

      if (mode === 'extend') {
        const result = await adminApi.extendPlan({ userId, days: numericDays, amount: numericAmount, currency, method, reference, note });
        await onDone(`تم تمديد ${PLAN_LABEL[result.plan]} لحد ${formatDate(result.plan_expires_at)}.`);
      } else if (mode === 'payment') {
        const result = await adminApi.recordPayment({
          userId, plan, amount: numericAmount, currency, method, reference, note, activate: true, days: numericDays,
        });
        await onDone(`تم تسجيل الدفعة وتفعيل ${PLAN_LABEL[plan]} لحد ${formatDate(result.plan_expires_at || null)}.`);
      } else {
        const result = await adminApi.activatePlan({ userId, plan, days: numericDays, amount: numericAmount, currency, method, reference, note });
        await onDone(`تم تفعيل ${PLAN_LABEL[result.plan]} لحد ${formatDate(result.plan_expires_at)}.`);
      }
    } catch (e: any) {
      onError(e?.message || 'تعذر تنفيذ العملية.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="تفعيل أو تمديد باقة"
      subtitle="كل عملية بتتسجل في سجل الأدمن بالاسم والوقت"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          {currentPlan !== 'spark' && (
            <Button loading={saving} onClick={() => submit('extend')}>تمديد فقط</Button>
          )}
          <Button variant="secondary" loading={saving} onClick={() => submit('activate')}>تفعيل الباقة</Button>
          {canRecordPayment && (
            <Button variant="success" loading={saving} onClick={() => submit('payment')}>
              <Banknote className="size-4" /> تسجيل الدفعة وتفعيل
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="الباقة">
            <Select value={plan} onChange={(event) => setPlan(event.target.value as PlanTier)}>
              {PLANS.map((option) => (
                <option key={option} value={option}>{PLAN_LABEL[option]}</option>
              ))}
            </Select>
          </Field>
          <Field label="المدة (أيام)" hint="Guardian مدى الحياة ومش محتاج مدة">
            <Input dir="ltr" inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value)} />
          </Field>
          <Field label="المبلغ">
            <Input dir="ltr" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </Field>
          <Field label="العملة">
            <Select value={currency} onChange={(event) => setCurrency(event.target.value)}>
              <option value="EGP">جنيه مصري (EGP)</option>
              <option value="USD">دولار (USD)</option>
              <option value="EUR">يورو (EUR)</option>
            </Select>
          </Field>
          <Field label="طريقة الدفع">
            <Select value={method} onChange={(event) => setMethod(event.target.value)}>
              {METHODS.map((option) => (
                <option key={option} value={option}>{METHOD_LABEL[option] || option}</option>
              ))}
            </Select>
          </Field>
          <Field label="المرجع / رقم العملية">
            <Input dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="مثال: 01012345678" />
          </Field>
        </div>
        <Field label="ملاحظة">
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="اختياري — بتتحفظ في السجل" />
        </Field>
      </div>
    </Modal>
  );
}

function ContactModal({
  open,
  onClose,
  detail,
  onDone,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  detail: UserDetail;
  onDone: (message: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const profile = detail.profile;
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(profile?.name || '');
    setPhone(profile?.phone || '');
    setAddress(profile?.address || '');
    setCity(profile?.city || '');
    setCountry(profile?.country || '');
    setNote('');
  }, [open, profile]);

  const save = async () => {
    setSaving(true);
    try {
      await adminApi.updateUser({ userId: profile?.id || '', name, phone, address, city, country, note });
      await onDone('تم تحديث بيانات المستخدم.');
    } catch (e: any) {
      onError(e?.message || 'تعذر حفظ البيانات.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="تعديل بيانات المستخدم"
      subtitle="التعديل بيتسجل في سجل الأدمن"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button variant="primary" loading={saving} onClick={save}>حفظ</Button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="الاسم"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field>
        <Field label="الموبايل"><Input dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" /></Field>
        <Field label="العنوان" className="sm:col-span-2"><Input value={address} onChange={(event) => setAddress(event.target.value)} /></Field>
        <Field label="المدينة"><Input value={city} onChange={(event) => setCity(event.target.value)} /></Field>
        <Field label="الدولة"><Input value={country} onChange={(event) => setCountry(event.target.value)} /></Field>
        <Field label="سبب التعديل" className="sm:col-span-2">
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="مثال: صحّح رقم الموبايل بعد اتصال" />
        </Field>
      </div>
    </Modal>
  );
}
