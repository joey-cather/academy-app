import UserInformation from './UserInformation';
import EnrollmentHistory from './EnrollmentHistory';

const DashboardProfilePage = () => {
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6">
      <div className="dashboard-content flex flex-col lg:flex-row gap-8">
        {/* 개인정보 변경 */}
        <UserInformation />

        {/* 수강 이력 */}
        <EnrollmentHistory />
      </div>
    </div>
  );
};

export default DashboardProfilePage;
