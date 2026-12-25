import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  Banknote,
  ChevronLeft,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { adminApi, AdminError } from './api';
import type { AdminIdentity } from './types';
import { Badge, Button, Spinner, cx } from './ui';
import Overview from './pages/Overview';
import UsersPage from './pages/Users';
import UserDetailPage from './pages/UserDetail';
import PaymentsPage from './pages/Payments';
import AdminsPage from './pages/Admins';
import AuditPage from './pages/Audit';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Users;
  permission: string | null;
  end?: boolean;
}

const NAV: NavItem[] = [
  { to: '/admin', label: 'نظرة عامة', icon: LayoutDashboard, permission: 'overview.read', end: true },
  { to: '/admin/users', label: 'المستخدمون', icon: Users, permission: 'users.read' },
  { to: '/admin/payments', label: 'المدفوعات', icon: Banknote, permission: 'payments.manage' },
  { to: '/admin/admins', label: 'الأدمنز', icon: ShieldCheck, permission: 'admins.manage' },
  { to: '/admin/audit', label: 'سجل العمليات', icon: Activity, permission: 'audit.read' },
];

export default function AdminApp() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimNote, setClaimNote] = useState<string | null>(null);

  const loadIdentity = useCallback(async () => {
    if (!user) {
      setIdentity(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const me = await adminApi.me();
      setIdentity(me);
    } catch (error) {
      setIdentity({ is_admin: false, reason: 'not_admin' });
      setClaimNote(error instanceof AdminError ? error.message : 'تعذر التحقق من صلاحياتك.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void loadIdentity();
  }, [authLoading, loadIdentity]);

  const permissions = useMemo(() => new Set(identity?.permissions || []), [identity]);

  const can = useCallback(
    (permission: string | null) => {
      if (!permission) return true;
      if (identity?.is_root) return true;
      return permissions.has(permission);
    },
    [identity, permissions],
  );

  const claimRoot = async () => {
    setClaiming(true);
    setClaimNote(null);
    try {
      const result = await adminApi.claimRoot();
      if (result.ok) {
        await loadIdentity();
      } else if (result.reason === 'root_exists') {
        setClaimNote('الموقع له مالك بالفعل. لو ده حسابك وأنت مش شايف اللوحة، راجع إيميل المالك في إعدادات الموقع.');
      } else {
        setClaimNote('الإيميل المسجل بيه الحساب ده مش إيميل مالك الموقع.');
      }
    } catch (error) {
      setClaimNote(error instanceof AdminError ? error.message : 'تعذر تنفيذ الطلب.');
    } finally {
      setClaiming(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08070f] text-white" dir="rtl">
        <Spinner label="بيتحقق من الصلاحيات..." />
      </div>
    );
  }

  if (!user) {
    return (
      <Gate
        title="لوحة التحكم محتاجة تسجيل دخول"
        body="سجّل دخول بحساب مالك الموقع أو بأي حساب أدمن، وبعدها ارجع للصفحة دي."
        action={
          <Link to="/auth?returnTo=/admin">
            <Button variant="primary">تسجيل الدخول</Button>
          </Link>
        }
      />
    );
  }

  if (!identity?.is_admin) {
    return (
      <Gate
        title="الصفحة دي لمالك الموقع والأدمنز"
        body="الحساب اللي داخل بيه مش من ضمن الأدمنز. لو أنت مالك الموقع، فعّل ملكيتك من الزر تحت."
        action={
          <div className="flex flex-col items-center gap-3">
            <Button variant="primary" loading={claiming} onClick={claimRoot}>
              فعّل ملكيتي على الموقع
            </Button>
            {claimNote && <p className="max-w-sm text-center text-xs text-amber-200/90">{claimNote}</p>}
            <Link to="/app" className="text-xs text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline">
              رجوع للتطبيق
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#08070f] text-white">
      <div className="mx-auto flex w-full max-w-[1500px]">
        <AdminSidebar identity={identity} can={can} />

        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#08070f]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-200">
                <ShieldAlert className="size-3" />
                لوحة المالك
              </span>
              <span className="truncate text-xs text-slate-400">
                {identity.name || identity.email}
                <span className="mx-1.5 text-slate-600">·</span>
                {identity.is_root ? 'مالك' : 'أدمن'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/app"
                className="hidden items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.08] sm:inline-flex"
              >
                التطبيق
                <ChevronLeft className="size-3.5" />
              </Link>
              <button
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/[0.08]"
              >
                <LogOut className="size-3.5" />
                خروج
              </button>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6">
            <Routes>
              <Route index element={can('overview.read') ? <Overview can={can} /> : <Forbidden />} />
              <Route path="users" element={can('users.read') ? <UsersPage can={can} /> : <Forbidden />} />
              <Route path="users/:userId" element={can('users.read') ? <UserDetailPage can={can} /> : <Forbidden />} />
              <Route path="payments" element={can('payments.manage') ? <PaymentsPage /> : <Forbidden />} />
              <Route path="admins" element={can('admins.manage') ? <AdminsPage identity={identity} /> : <Forbidden />} />
              <Route path="audit" element={can('audit.read') ? <AuditPage /> : <Forbidden />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </main>
        </div>
      </div>

      <AdminBottomNav can={can} />
    </div>
  );
}

function AdminSidebar({ identity, can }: { identity: AdminIdentity; can: (permission: string | null) => boolean }) {
  const items = NAV.filter((item) => can(item.permission));

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-white/[0.07] bg-[#0b0a12] px-3 py-5 lg:flex">
      <div className="px-2">
        <p className="text-sm font-bold tracking-tight text-white">LingoVers</p>
        <p className="mt-0.5 text-[11px] text-slate-400">لوحة إدارة الموقع</p>
      </div>

      <nav className="mt-6 flex flex-1 flex-col gap-1">
        {items.map((item) => (
          <NavItemLink key={item.to} item={item} />
        ))}
      </nav>

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11px] text-slate-400">
        <p className="font-semibold text-slate-200">{identity.is_root ? 'مالك الموقع' : 'أدمن'}</p>
        <p className="mt-1 break-all">{identity.email}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          {identity.is_root ? (
            <Badge className="border-emerald-400/30 bg-emerald-500/15 text-emerald-200">
              <BadgeCheck className="size-3" /> كل الصلاحيات
            </Badge>
          ) : (
            (identity.permissions || []).slice(0, 3).map((permission) => (
              <Badge key={permission}>{permission}</Badge>
            ))
          )}
        </p>
      </div>
    </aside>
  );
}

function NavItemLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition',
          isActive ? 'bg-violet-500/15 font-semibold text-violet-100' : 'text-slate-300 hover:bg-white/[0.05]',
        )
      }
    >
      <Icon className="size-4" />
      {item.label}
    </NavLink>
  );
}

function AdminBottomNav({ can }: { can: (permission: string | null) => boolean }) {
  const location = useLocation();
  const items = NAV.filter((item) => can(item.permission));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-[#0b0a12]/95 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cx(
                'flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px]',
                active ? 'text-violet-200' : 'text-slate-400',
              )}
            >
              <Icon className="size-[18px]" />
              {item.label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

function Gate({ title, body, action }: { title: string; body: string; action: ReactNode }) {
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-[#08070f] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#111019] p-6 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/10 text-violet-200">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="text-lg font-bold text-white">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
        <div className="mt-5">{action}</div>
      </div>
    </div>
  );
}

function Forbidden() {
  return (
    <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-6 text-center text-sm text-amber-100">
      الصفحة دي محتاجة صلاحية مش موجودة في حسابك. كلّم مالك الموقع لو محتاجها.
    </div>
  );
}
