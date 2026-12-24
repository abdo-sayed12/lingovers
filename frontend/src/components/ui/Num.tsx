import type { ReactNode } from 'react';

/**
 * A numeric run that must keep its logical order inside an RTL interface.
 *
 * The bidi algorithm treats the characters between two numbers as neutral, so
 * an Arabic paragraph re-orders "2 / 26" into "26 / 2" and "35 / 50 XP" into
 * "XP 50 / 35". The HTML dir attribute isolates the run (unicode-bidi:
 * isolate) and pins it to left-to-right, so ratios, percentages, scores and
 * signed XP always read the way they are written.
 */
export function Num({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={`inline-block ${className}`}>
      {children}
    </span>
  );
}
