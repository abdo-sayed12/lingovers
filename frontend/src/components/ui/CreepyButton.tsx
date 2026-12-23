import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface CreepyButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  coverClassName?: string;
}

type Coords = {
  x: number;
  y: number;
};

export const CreepyButton = ({
  children,
  className,
  coverClassName,
  onClick,
  disabled,
  type = 'button',
  ...props
}: CreepyButtonProps) => {
  const eyesRef = useRef<HTMLSpanElement>(null);
  const [eyeCoords, setEyeCoords] = useState<Coords>({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const updateEyes = (e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    const userEvent = 'touches' in e ? (e as React.TouchEvent).touches[0] : (e as React.MouseEvent);
    if (!eyesRef.current || !userEvent) return;

    const eyesRect = eyesRef.current.getBoundingClientRect();
    const eyesCenter = {
      x: eyesRect.left + eyesRect.width / 2,
      y: eyesRect.top + eyesRect.height / 2,
    };

    const dx = userEvent.clientX - eyesCenter.x;
    const dy = userEvent.clientY - eyesCenter.y;
    const angle = Math.atan2(-dy, dx) + Math.PI / 2;

    const visionRangeX = 180;
    const visionRangeY = 75;
    const distance = Math.hypot(dx, dy);

    const x = (Math.sin(angle) * Math.min(distance, visionRangeX)) / visionRangeX;
    const y = (Math.cos(angle) * Math.min(distance, visionRangeY)) / visionRangeY;

    setEyeCoords({ x, y });
  };

  const resetEyes = () => {
    setEyeCoords({ x: 0, y: 0 });
    setIsHovered(false);
  };

  const pupilStyle = {
    transform: `translate(calc(-50% + ${eyeCoords.x * 50}%), calc(-50% + ${eyeCoords.y * 50}%))`,
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'group relative inline-flex min-w-[7.5em] cursor-pointer select-none items-center justify-center rounded-xl bg-[#070510] outline-none',
        'border border-violet-500/35 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08070f]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      onClick={onClick}
      onMouseMove={(e) => {
        updateEyes(e);
        if (!disabled) setIsHovered(true);
      }}
      onTouchMove={updateEyes}
      onMouseLeave={resetEyes}
      onFocus={() => {
        if (!disabled) setIsHovered(true);
      }}
      onBlur={() => setIsHovered(false)}
      {...props}
    >
      {/* Eyes Container */}
      <span
        ref={eyesRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[0.45em] right-[0.9em] z-0 flex h-[0.75em] items-center gap-[0.35em]"
      >
        <motion.span
          className="relative w-[0.75em] overflow-hidden rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]"
          animate={{ height: ['0.75em', '0.75em', '0em', '0.75em'] }}
          transition={{
            duration: 3,
            times: [0, 0.92, 0.96, 1],
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <span
            className="absolute left-1/2 top-1/2 h-[0.375em] w-[0.375em] rounded-full bg-[#090714] transition-transform duration-75 ease-out"
            style={pupilStyle}
          />
        </motion.span>
        <motion.span
          className="relative w-[0.75em] overflow-hidden rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]"
          animate={{ height: ['0.75em', '0.75em', '0em', '0.75em'] }}
          transition={{
            duration: 3,
            times: [0, 0.92, 0.96, 1],
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <span
            className="absolute left-1/2 top-1/2 h-[0.375em] w-[0.375em] rounded-full bg-[#090714] transition-transform duration-75 ease-out"
            style={pupilStyle}
          />
        </motion.span>
      </span>

      {/* Hinged Button Cover */}
      <motion.span
        className={cn(
          'absolute inset-0 flex origin-[1.25em_50%] items-center justify-center gap-2 rounded-xl px-4 py-2 font-bold tracking-wide text-white',
          'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-amber-500 shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.18),0_8px_22px_-6px_rgba(139,92,246,0.55)]',
          coverClassName,
        )}
        animate={{
          rotate: isHovered ? -11 : 0,
        }}
        transition={{
          type: 'spring',
          stiffness: 300,
          damping: 20,
          mass: 0.8,
        }}
      >
        {children}
      </motion.span>

      {/* Invisible placeholder to maintain exact intrinsic size */}
      <span className="inline-flex items-center justify-center gap-2 px-4 py-2 font-bold tracking-wide opacity-0">
        {children}
      </span>
    </button>
  );
};

export default CreepyButton;
