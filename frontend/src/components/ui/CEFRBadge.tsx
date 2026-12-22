import type { CEFRLevel } from '@/types';

const COLORS: Record<string, string> = {
  A0: 'border-slate-400/30 bg-slate-500/20 text-slate-200',
  A1: 'border-sky-400/30 bg-sky-500/20 text-sky-200',
  A2: 'border-cyan-400/30 bg-cyan-500/20 text-cyan-200',
  B1: 'border-emerald-400/30 bg-emerald-500/20 text-emerald-200',
  B2: 'border-violet-400/40 bg-violet-500/20 text-violet-200',
  C1: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
};

export function CEFRBadge({ level, size = 'sm' }: { level: CEFRLevel; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
  return (
    <span className={`inline-flex items-center rounded-full border font-bold ${cls} ${COLORS[level] || COLORS.A1}`}>
      {level}
    </span>
  );
}
