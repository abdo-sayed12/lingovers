import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { CreepyButton } from './CreepyButton';
import { LiquidButton } from './LiquidButton';
import { PopButton } from './PopButton';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'dark';
type Size = 'sm' | 'md' | 'lg';
export type ButtonEffect = 'auto' | 'creepy' | 'liquid' | 'pop';

const SIZE_CLASSES: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

const CREEPY_COVER: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 text-white',
  secondary: 'bg-[#221b3b] text-slate-100',
  outline: 'bg-[#17122b] text-violet-200 border border-violet-400/50',
  ghost: 'bg-[#141026] text-slate-200',
  accent: 'bg-gradient-to-r from-teal-500 to-emerald-500 text-white',
  dark: 'bg-[#110d1f] text-white',
};

function resolvePageEffect(pathname: string): Exclude<ButtonEffect, 'auto'> {
  // Per-page variety: each section of LingoVerse has its own signature button physics
  if (
    pathname.startsWith('/auth') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/app/speaking') ||
    pathname.startsWith('/app/settings')
  ) {
    return 'creepy';
  }

  if (
    pathname.startsWith('/pricing') ||
    pathname === '/app' ||
    pathname.startsWith('/app/ai-tutor') ||
    pathname.startsWith('/app/writing') ||
    pathname.startsWith('/contact') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/refund')
  ) {
    return 'liquid';
  }

  // Landing, Languages, Reading, Listening, MovieClips, Roadmap, Onboarding, Placement
  return 'pop';
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  effect?: ButtonEffect;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  effect = 'auto',
  className = '',
  children,
  type = 'button',
  ...rest
}: Props) {
  let pathname = '/';
  try {
    pathname = useLocation().pathname;
  } catch {
    pathname = '/';
  }

  // Keep ghost buttons ultra-compact with crisp liquid micro-interaction
  if (variant === 'ghost') {
    return (
      <LiquidButton
        type={type}
        variant="dark"
        size={size === 'md' ? 'default' : size}
        fillColor="rgba(139, 92, 246, 0.28)"
        borderColor="rgba(255, 255, 255, 0.08)"
        textColor="#cbd5e1"
        activeTextColor="#ffffff"
        className={`rounded-xl border font-semibold ${SIZE_CLASSES[size]} ${className}`}
        {...rest}
      >
        {children}
      </LiquidButton>
    );
  }

  const activeEffect = effect === 'auto' ? resolvePageEffect(pathname) : effect;

  if (activeEffect === 'creepy') {
    return (
      <CreepyButton
        type={type}
        className={className}
        coverClassName={`${CREEPY_COVER[variant]} ${SIZE_CLASSES[size]}`}
        {...rest}
      >
        {children}
      </CreepyButton>
    );
  }

  if (activeEffect === 'liquid') {
    const liquidVariant =
      variant === 'accent'
        ? 'accent'
        : variant === 'primary'
        ? 'gold'
        : variant === 'outline'
        ? 'default'
        : 'dark';

    return (
      <LiquidButton
        type={type}
        variant={liquidVariant}
        size={size === 'md' ? 'default' : size}
        className={`rounded-xl ${className}`}
        {...rest}
      >
        {children}
      </LiquidButton>
    );
  }

  const popTone =
    variant === 'primary'
      ? 'amber'
      : variant === 'accent'
      ? 'emerald'
      : variant === 'outline'
      ? 'violet'
      : 'obsidian';

  return (
    <PopButton
      type={type}
      tone={popTone}
      className={`${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </PopButton>
  );
}
