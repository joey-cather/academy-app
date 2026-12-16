'use client';

import DashboardLayout from './DashboardLayout';
import SearchBar from './SearchBar';
import DashboardCoursesList from './DashboardCoursesList';

const DashboardCoursesPage = () => {
  return (
    <DashboardLayout>
      <div className="w-5xl mx-auto px-4 py-6">
        {/* 검색/필터 바 */}
        <SearchBar />

        {/* 강좌 목록 */}
        <DashboardCoursesList />
      </div>
    </DashboardLayout>
  );
};

export default DashboardCoursesPage;
