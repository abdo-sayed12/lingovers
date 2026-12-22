interface Props {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}

export function Toggle({ checked, onChange, label }: Props) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
      <div
        onClick={() => onChange(!checked)}
        className={`relative h-4 w-8 rounded-full transition-all ${checked ? 'bg-violet-500' : 'bg-white/20'}`}
      >
        <div
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${checked ? 'left-4' : 'left-0.5'}`}
        />
      </div>
      {label}
    </label>
  );
}
