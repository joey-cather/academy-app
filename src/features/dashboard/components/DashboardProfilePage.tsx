'use client';

import DashboardLayout from './DashboardLayout';
import UserInformation from './UserInformation';
import EnrollmentHistory from './EnrollmentHistory';

const DashboardProfilePage = () => {
  return (
    <DashboardLayout>
      <div className="w-5xl mx-auto px-4 py-6">
        <div className="dashboard-content flex flex-col lg:flex-row gap-8">
          {/* 개인정보 변경 */}
          <UserInformation />

          {/* 수강 이력 */}
          <EnrollmentHistory />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DashboardProfilePage;
