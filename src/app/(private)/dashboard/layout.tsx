import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import DashboardLayout from '@/src/features/dashboard/components/DashboardLayout';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardRouteLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      <DashboardLayout>{children}</DashboardLayout>
    </div>
  );
}
