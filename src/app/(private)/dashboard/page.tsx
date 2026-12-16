import DashboardPage from '@/src/features/dashboard/components/DashboardPage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '대시보드 | 아카데미 앱',
};

export default function Dashboard() {
  return <DashboardPage />;
}
