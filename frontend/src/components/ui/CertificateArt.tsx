/**
 * Placeholder artwork for certificates, in one file.
 *
 * A designer replaces these two components with the real seal and signature
 * (an <img src="/certificate/seal.svg" /> and the like) without touching any
 * page, logic or PDF code. The PDF has its own swap point: drop seal.png and
 * signature.png into backend/assets/certificate and they are picked up
 * automatically.
 */
export function CertificateSeal({ label, size = 120 }: { label: string; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative flex items-center justify-center rounded-full border-[3px] border-violet-600"
        style={{ width: size, height: size }}
      >
        <div className="absolute inset-[10px] rounded-full border border-amber-500/70" />
        <span className="font-black tracking-tight text-violet-700" style={{ fontSize: size * 0.34 }}>
          LV
        </span>
      </div>
      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">{label}</span>
    </div>
  );
}

export function SignaturePlaceholder({ width = 220 }: { width?: number }) {
  return (
    <svg viewBox="0 0 220 60" width={width} height={(width / 220) * 60} aria-hidden="true">
      <path
        d="M6 42c18-26 30 10 44-6 12-14 20 22 34 6 12-14 22 8 34-2 12-10 20 4 32-8"
        fill="none"
        stroke="#2b2350"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
