import DashboardCoursesPage from '@/src/features/dashboard/components/DashboardCoursesPage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '내 강좌 | 아카데미 앱',
};

export default function DashboardCourses() {
  return <DashboardCoursesPage />;
}
