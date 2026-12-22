export function ProgressBar({ value, color = 'bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400' }: { value: number; color?: string }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-white/10">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
