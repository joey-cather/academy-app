import { ProgressSummary } from './ProgressSummary';
import { ActiveCourses } from './ActiveCourses';
import { RecentActivity } from './RecentActivity';

const DashboardPage = () => {
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6">
      {/* 환영 메시지 및 진도 요약 */}
      <ProgressSummary />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* 수강 중인 강좌 */}
        <ActiveCourses />

        {/* 최근 활동 */}
        <RecentActivity />
      </div>
    </div>
  );
};

export default DashboardPage;
