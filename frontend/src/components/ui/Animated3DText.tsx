import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface Animated3DTextProps {
  children: ReactNode;
  className?: string;
  mouseX?: number;
  mouseY?: number;
  delay?: number;
}

/**
 * 3D Perspective Typography with staggered 3D flip-in + live mouse-reactive 3D tilt.
 */
export function Animated3DText({
  children,
  className = '',
  mouseX = 0,
  mouseY = 0,
  delay = 0,
}: Animated3DTextProps) {
  return (
    <div style={{ perspective: '900px' }} className="inline-block">
      <motion.div
        initial={{ opacity: 0, rotateX: -65, y: 24, scale: 0.92 }}
        animate={{
          opacity: 1,
          rotateX: mouseY * -10,
          rotateY: mouseX * 12,
          y: 0,
          scale: 1,
        }}
        transition={{
          opacity: { duration: 0.6, delay },
          y: { duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] },
          rotateX: { type: 'spring', stiffness: 120, damping: 16 },
          rotateY: { type: 'spring', stiffness: 120, damping: 16 },
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className={`text-3d-cosmic ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
}
