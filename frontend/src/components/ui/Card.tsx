import type { HTMLAttributes, ReactNode } from 'react';

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ children, className = '', ...rest }: Props) {
  return (
    <div
      className={`glass-panel rounded-2xl text-slate-100 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
