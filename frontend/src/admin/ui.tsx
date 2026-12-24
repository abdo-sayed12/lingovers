import * as React from 'react';
import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cx(
        'rounded-2xl border border-white/[0.07] bg-[#111019]/80 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]',
        className,
      )}
    >
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="truncate text-[15px] font-semibold text-white">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cx('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'violet',
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'violet' | 'emerald' | 'sky' | 'amber' | 'rose';
}) {
  const tones: Record<string, string> = {
    violet: 'from-violet-500/15 text-violet-300',
    emerald: 'from-emerald-500/15 text-emerald-300',
    sky: 'from-sky-500/15 text-sky-300',
    amber: 'from-amber-500/15 text-amber-300',
    rose: 'from-rose-500/15 text-rose-300',
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111019] p-4">
      <div className={cx('pointer-events-none absolute inset-x-0 -top-16 h-32 bg-gradient-to-b to-transparent', tones[tone])} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">{value}</p>
          {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
        </div>
        {icon && <span className={cx('shrink-0 rounded-xl bg-white/[0.04] p-2', tones[tone].split(' ')[1])}>{icon}</span>}
      </div>
    </div>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        className || 'border-white/10 bg-white/[0.05] text-slate-300',
      )}
    >
      {children}
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  loading,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-violet-600 text-white hover:bg-violet-500 border-violet-500/40',
    secondary: 'bg-white/[0.06] text-slate-100 hover:bg-white/[0.1] border-white/10',
    ghost: 'bg-transparent text-slate-300 hover:bg-white/[0.06] border-transparent',
    danger: 'bg-rose-600/90 text-white hover:bg-rose-500 border-rose-500/40',
    success: 'bg-emerald-600/90 text-white hover:bg-emerald-500 border-emerald-500/40',
  };

  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl border font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        variants[variant],
        className,
      )}
    >
      {loading && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-[12px] font-medium text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0b0a12] px-3 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20';

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputClass, 'appearance-none', props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputClass, 'min-h-[80px] resize-y', props.className)} />;
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#12111c] shadow-2xl sm:rounded-2xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/[0.07] bg-[#12111c]/95 px-5 py-4 backdrop-blur">
          <div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="px-5 py-4">{children}</div>
        {footer && <footer className="sticky bottom-0 border-t border-white/[0.07] bg-[#12111c]/95 px-5 py-3 backdrop-blur">{footer}</footer>}
      </div>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-400">
      <Loader2 className="size-4 animate-spin" />
      {label || 'بيحمّل...'}
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <p className="text-sm font-semibold text-slate-200">{title}</p>
      {hint && <p className="max-w-sm text-xs text-slate-400">{hint}</p>}
      {action}
    </div>
  );
}

export interface ToastState {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  const show = (tone: ToastState['tone'], message: string) => {
    setToast({ id: Date.now(), tone, message });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return {
    toast,
    success: (message: string) => show('success', message),
    error: (message: string) => show('error', message),
    dismiss: () => setToast(null),
  };
}

export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  if (!toast) return null;
  const success = toast.tone === 'success';

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-20 z-[60] flex justify-center sm:bottom-6 sm:justify-start">
      <div
        role="status"
        className={cx(
          'pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl border px-3.5 py-3 text-sm shadow-xl',
          success
            ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-100'
            : 'border-rose-400/30 bg-rose-500/15 text-rose-100',
        )}
      >
        {success ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" />}
        <span className="flex-1">{toast.message}</span>
        <button onClick={onDismiss} aria-label="إغلاق" className="rounded p-0.5 opacity-70 hover:opacity-100">
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function DataTable({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] border-collapse text-right text-sm">
        <thead>
          <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wide text-slate-400">{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cx('whitespace-nowrap px-3 py-2.5 font-medium', className)}>{children}</th>;
}

export function Td({
  children,
  className,
  dir,
}: {
  children?: ReactNode;
  className?: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <td dir={dir} className={cx('whitespace-nowrap border-b border-white/[0.04] px-3 py-3 text-slate-200', className)}>
      {children}
    </td>
  );
}
