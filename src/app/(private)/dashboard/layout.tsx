import type { ReactNode } from 'react';
import DashboardLayout from '@/src/features/dashboard/components/DashboardLayout';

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
