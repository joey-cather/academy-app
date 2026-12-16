import type { ReactNode } from 'react';

interface StatusMessageProps {
  kind: 'loading' | 'error' | 'empty';
  children: ReactNode;
  className?: string;
}

export default function StatusMessage({
  kind,
  children,
  className = '',
}: StatusMessageProps) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mt-8 w-full rounded-lg px-4 py-6 text-center text-sm ${
        kind === 'error'
          ? 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
      } ${className}`}
    >
      {children}
    </p>
  );
}
