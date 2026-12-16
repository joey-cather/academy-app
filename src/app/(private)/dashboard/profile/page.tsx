import DashboardProfilePage from '@/src/features/dashboard/components/DashboardProfilePage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '내 정보 | 아카데미 앱',
};

export default function DashboardProfile() {
  return <DashboardProfilePage />;
}
