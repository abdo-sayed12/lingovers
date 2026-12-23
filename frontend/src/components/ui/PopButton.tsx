import React from 'react';
import { cn } from '@/lib/utils';

type PopTone = 'violet' | 'amber' | 'emerald' | 'obsidian';

const TONE_CLASSES: Record<PopTone, string> = {
  violet: [
    'text-white bg-gradient-to-b from-violet-500 to-violet-600 border-2 border-violet-300/70',
    'shadow-[0_6px_0_-1px_#4c1d95,0_6px_0_0_#a78bfa,0_12px_20px_-4px_rgba(139,92,246,0.45)]',
    'hover:brightness-110 hover:translate-y-[2px] hover:shadow-[0_4px_0_-1px_#4c1d95,0_4px_0_0_#a78bfa,0_8px_14px_-4px_rgba(139,92,246,0.45)]',
    'active:translate-y-[6px] active:shadow-[0_0px_0_-1px_#4c1d95,0_0px_0_0_#a78bfa,0_0px_0_0_rgba(0,0,0,0)]',
  ].join(' '),
  amber: [
    'text-[#241300] bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 border-2 border-amber-200',
    'shadow-[0_6px_0_-1px_#92400e,0_6px_0_0_#fde68a,0_14px_24px_-4px_rgba(245,158,11,0.45)]',
    'hover:brightness-105 hover:translate-y-[2px] hover:shadow-[0_4px_0_-1px_#92400e,0_4px_0_0_#fde68a,0_8px_16px_-4px_rgba(245,158,11,0.45)]',
    'active:translate-y-[6px] active:shadow-[0_0px_0_-1px_#92400e,0_0px_0_0_#fde68a,0_0px_0_0_rgba(0,0,0,0)]',
  ].join(' '),
  emerald: [
    'text-[#052017] bg-gradient-to-b from-emerald-300 to-teal-400 border-2 border-emerald-200',
    'shadow-[0_6px_0_-1px_#065f46,0_6px_0_0_#6ee7b7,0_12px_20px_-4px_rgba(16,185,129,0.4)]',
    'hover:brightness-105 hover:translate-y-[2px] hover:shadow-[0_4px_0_-1px_#065f46,0_4px_0_0_#6ee7b7,0_8px_14px_-4px_rgba(16,185,129,0.4)]',
    'active:translate-y-[6px] active:shadow-[0_0px_0_-1px_#065f46,0_0px_0_0_#6ee7b7,0_0px_0_0_rgba(0,0,0,0)]',
  ].join(' '),
  obsidian: [
    'text-slate-100 bg-[#1b1630] border-2 border-white/20',
    'shadow-[0_6px_0_-1px_#0b0817,0_6px_0_0_rgba(255,255,255,0.2),0_12px_20px_-5px_rgba(0,0,0,0.65)]',
    'hover:bg-[#231d3d] hover:translate-y-[2px] hover:shadow-[0_4px_0_-1px_#0b0817,0_4px_0_0_rgba(255,255,255,0.2),0_8px_14px_-5px_rgba(0,0,0,0.6)]',
    'active:translate-y-[6px] active:shadow-[0_0px_0_-1px_#0b0817,0_0px_0_0_rgba(255,255,255,0.2),0_0px_0_0_rgba(0,0,0,0)]',
  ].join(' '),
};

export interface PopButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: PopTone;
}

export function PopButton({
  className,
  tone = 'violet',
  children = 'Learn More',
  type = 'button',
  ...props
}: PopButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'group relative inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-bold tracking-wide',
        'transition-all duration-150 ease-[cubic-bezier(0,0,0.58,1)]',
        'disabled:pointer-events-none disabled:opacity-50',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export default PopButton;
