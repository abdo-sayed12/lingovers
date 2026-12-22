import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'dark';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 text-white hover:brightness-110 shadow-lg shadow-violet-600/25',
  secondary:
    'border border-white/10 bg-white/[0.07] text-slate-100 hover:bg-white/[0.12]',
  outline:
    'border border-violet-400/50 text-violet-200 hover:bg-violet-500/15',
  ghost:
    'text-slate-300 hover:bg-white/10 hover:text-white',
  accent:
    'bg-gradient-to-r from-teal-500 to-emerald-500 text-white hover:brightness-110 shadow-lg shadow-teal-500/20',
  dark:
    'border border-white/15 bg-black/50 text-white hover:bg-black/70',
};

const SIZE: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...rest }: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
