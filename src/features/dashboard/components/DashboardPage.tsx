'use client';

import { ProgressSummary } from './ProgressSummary';
import { ActiveCourses } from './ActiveCourses';
import { RecentActivity } from './RecentActivity';
import DashboardLayout from './DashboardLayout';

const DashboardPage = () => {
  return (
    <DashboardLayout>
      <div className="w-5xl mx-auto px-4 py-6">
        {/* 환영 메시지 및 진도 요약 */}
        <ProgressSummary />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* 수강 중인 강좌 */}
          <ActiveCourses />

          {/* 최근 활동 */}
          <RecentActivity />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DashboardPage;
