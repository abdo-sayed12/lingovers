import { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

interface LingoVerseLogo3DProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  hideWordmarkBelowSm?: boolean;
  subtitle?: string;
}

const DIM = {
  sm: 36,
  md: 42,
  lg: 54,
};

/**
 * Faceted 3D Kinetic Prism Logo for LingoVerse.
 * Uses real spring-damper physics (stiffness: 340, damping: 18) for snappy 3D magnetic tilt,
 * multi-layer Z-extruded monogram depth, orbiting gold ring, and click spin-impulse.
 */
export function LingoVerseLogo3D({
  size = 'sm',
  showWordmark = true,
  hideWordmarkBelowSm = false,
  subtitle,
}: LingoVerseLogo3DProps) {
  const px = DIM[size];
  const prefersReduced = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [spinCount, setSpinCount] = useState(0);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  // Snappy, sculptural spring physics (high stiffness, crisp overshoot — never mushy/soft)
  const springCfg = { stiffness: 340, damping: 18, mass: 0.7 };
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [24, -24]), springCfg);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-26, 26]), springCfg);
  const sheenX = useSpring(useTransform(mx, [-0.5, 0.5], [-40, 40]), springCfg);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const handleImpulse = () => {
    if (!prefersReduced) setSpinCount((c) => c + 1);
  };

  return (
    <div
      ref={boxRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={handleImpulse}
      className="group inline-flex select-none items-center gap-2.5"
      style={{ perspective: 700 }}
    >
      <motion.div
        style={
          prefersReduced
            ? { width: px, height: px }
            : {
                width: px,
                height: px,
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        animate={prefersReduced ? undefined : { rotateZ: spinCount * 360 }}
        transition={{ type: 'spring', stiffness: 220, damping: 16, mass: 0.85 }}
        whileHover={prefersReduced ? undefined : { scale: 1.08 }}
        whileTap={prefersReduced ? undefined : { scale: 0.92 }}
        className="relative flex flex-shrink-0 items-center justify-center"
      >
        {/* Sharp geometric glow aura behind prism */}
        <div
          className="pointer-events-none absolute inset-0 opacity-75 blur-[6px] transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: 'conic-gradient(from 45deg, #7c3aed, #ec4899, #f59e0b, #7c3aed)',
            clipPath: 'polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)',
            transform: 'translateZ(-10px)',
          }}
        />

        {/* Back metallic chamfer plate (Z = -5px) */}
        <div
          className="absolute inset-0 border border-amber-400/50 bg-[#0b0718]"
          style={{
            clipPath: 'polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)',
            transform: 'translateZ(-5px)',
          }}
        />

        {/* Main Faceted Obsidian & Violet Prism Body (Z = 0px) */}
        <div
          className="relative flex h-full w-full items-center justify-center overflow-hidden border border-violet-400/60"
          style={{
            clipPath: 'polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)',
            background:
              'linear-gradient(135deg, #1b1138 0%, #3b1270 42%, #130b29 72%, #4a145c 100%)',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -2px 6px rgba(9,7,20,0.9)',
          }}
        >
          {/* Specular metallic diagonal sweep */}
          <motion.div
            style={prefersReduced ? undefined : { x: sheenX }}
            className="pointer-events-none absolute -inset-y-2 left-1/3 w-3 rotate-[25deg] bg-gradient-to-b from-transparent via-white/35 to-transparent"
          />

          {/* Orbiting Tilted Gold-Magenta Kinetic Ring */}
          <svg
            viewBox="0 0 64 64"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="lvRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="50%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
              <linearGradient id="lvFacet" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#e9d5ff" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>

            {/* Sharp faceted frame bevel */}
            <polygon
              points="18,2 46,2 62,18 62,46 46,62 18,62 2,46 2,18"
              fill="none"
              stroke="url(#lvRingGrad)"
              strokeWidth="2.2"
              opacity="0.95"
            />

            {/* Tilted orbital ring */}
            <ellipse
              cx="32"
              cy="32"
              rx="27"
              ry="10"
              transform="rotate(-24 32 32)"
              fill="none"
              stroke="url(#lvRingGrad)"
              strokeWidth="1.8"
              strokeDasharray="6 3"
              opacity="0.85"
            >
              {!prefersReduced && (
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="-24 32 32"
                  to="336 32 32"
                  dur="10s"
                  repeatCount="indefinite"
                />
              )}
            </ellipse>
          </svg>

          {/* Extruded 3D Architectural "LV" Monogram (Z = +8px) */}
          <svg
            viewBox="0 0 64 64"
            className="relative z-10 h-[76%] w-[76%] drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
            style={{ transform: 'translateZ(9px)' }}
            aria-hidden="true"
          >
            {/* Extrusion shadow layer */}
            <path
              d="M15 17 H23 V41 H34 V48 H15 Z M31 17 H39 L44 37 L49 17 H56 L47 48 H39 Z"
              fill="#090714"
              transform="translate(2.2, 2.6)"
              opacity="0.85"
            />
            {/* Sharp chiseled front LV */}
            <path
              d="M15 17 H23 V41 H34 V48 H15 Z"
              fill="url(#lvFacet)"
            />
            <path
              d="M31 17 H39 L44 37 L49 17 H56 L47 48 H39 Z"
              fill="url(#lvRingGrad)"
            />
          </svg>
        </div>
      </motion.div>

      {showWordmark && (
        <div className={hideWordmarkBelowSm ? 'hidden min-[380px]:block' : 'block'}>
          <div
            dir="ltr"
            className={`font-impact font-black tracking-tight text-white ${
              size === 'lg' ? 'text-2xl leading-none' : size === 'md' ? 'text-xl leading-none' : 'text-lg leading-none'
            }`}
          >
            Lingo
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
              Verse
            </span>
          </div>
          {subtitle && <div className="mt-0.5 text-[10px] font-medium text-slate-400">{subtitle}</div>}
        </div>
      )}
    </div>
  );
}
