import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import ReactQueryProvider from '@/src/shared/providers/ReactQueryProvider';
import { NotificationProvider } from '@/src/shared/providers/NotificationProvider';

export function TestProviders({ children }: { children: ReactNode }) {
  return (
    <ReactQueryProvider>
      <NotificationProvider>{children}</NotificationProvider>
    </ReactQueryProvider>
  );
}

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { ...options, wrapper: TestProviders });
}
