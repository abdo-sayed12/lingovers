import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export interface MorphWordItem {
  text: string;
  render?: React.ReactNode;
}

export interface MorphTextProps {
  words?: Array<string | MorphWordItem>;
  interval?: number;
  subtext?: string;
  fontSize?: string;
  fontFamily?: string;
  className?: string;
  textClassName?: string;
  subtextClassName?: string;
}

export function MorphText({
  words = ['LingoVerse', 'SPEAK', 'MASTER'],
  interval = 3000,
  subtext,
  fontSize = 'clamp(2.5rem, 6.8vw, 4.75rem)',
  fontFamily = '"Space Grotesk", sans-serif',
  className,
  textClassName,
  subtextClassName,
}: MorphTextProps) {
  const uid = useId().replace(/:/g, '');
  const filterId = `morph-threshold-${uid}`;

  const totalDuration = (interval / 1000) * words.length;
  const wordDuration = interval / 1000;

  return (
    <div className={cn('morph-text-root relative flex flex-col items-center', className)}>
      {/* Threshold SVG filter (applied on desktop >=768px for 120Hz mobile smoothness) */}
      <svg
        aria-hidden="true"
        focusable="false"
        style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
      >
        <defs>
          <filter id={filterId}>
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 25 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        className={cn('morph-text-container relative select-none tracking-tight', textClassName)}
        style={{
          fontSize,
          fontWeight: 700,
          fontFamily,
          ['--morph-filter' as string]: `url(#${filterId})`,
        }}
      >
        <div
          className="morph-word-rotator relative flex items-center justify-center"
          style={{ height: '1.22em', minWidth: 'min(90vw, 11.5ch)' }}
        >
          {words.map((item, i) => {
            const key = typeof item === 'string' ? `${item}-${i}` : `${item.text}-${i}`;
            const content = typeof item === 'string' ? item : (item.render ?? item.text);
            return (
              <span
                key={key}
                className="morph-word absolute will-change-[transform,opacity]"
                style={{
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  opacity: 0,
                  whiteSpace: 'nowrap',
                  animationName: 'morph-word-rotate',
                  animationTimingFunction: 'ease-in-out',
                  animationIterationCount: 'infinite',
                  animationFillMode: 'both',
                  animationDelay: `${i * wordDuration}s`,
                  animationDuration: `${totalDuration}s`,
                }}
              >
                {content}
              </span>
            );
          })}
        </div>
      </div>

      {subtext && (
        <p
          className={cn('morph-subtext mt-3 uppercase tracking-[0.2em] text-slate-300', subtextClassName)}
          style={{
            fontSize: '0.95rem',
            opacity: 0,
            animation: 'morph-fade-up 1s ease-out 0.6s forwards',
            fontFamily,
          }}
        >
          {subtext}
        </p>
      )}

      <style>{`
        @media (min-width: 768px) {
          .morph-text-container {
            filter: var(--morph-filter);
          }
          @keyframes morph-word-rotate {
            0% {
              opacity: 0;
              filter: blur(18px);
              transform: translate(-50%, -50%) scale(0.82);
            }
            5% {
              opacity: 0.5;
              filter: blur(8px);
            }
            15%, 35% {
              opacity: 1;
              filter: blur(0px);
              transform: translate(-50%, -50%) scale(1);
            }
            45% {
              opacity: 0.5;
              filter: blur(8px);
            }
            50%, 100% {
              opacity: 0;
              filter: blur(18px);
              transform: translate(-50%, -50%) scale(1.18);
            }
          }
        }

        @media (max-width: 767px) {
          @keyframes morph-word-rotate {
            0% {
              opacity: 0;
              transform: translate(-50%, -50%) scale(0.86);
            }
            12%, 34% {
              opacity: 1;
              transform: translate(-50%, -50%) scale(1);
            }
            48%, 100% {
              opacity: 0;
              transform: translate(-50%, -50%) scale(1.12);
            }
          }
        }

        @keyframes morph-fade-up {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .morph-word {
            animation: none !important;
            opacity: 0 !important;
          }
          .morph-word:first-child {
            opacity: 1 !important;
            filter: none !important;
            transform: translate(-50%, -50%) scale(1) !important;
          }
        }
      `}</style>
    </div>
  );
}

export default MorphText;
