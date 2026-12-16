import SearchBar from './SearchBar';
import DashboardCoursesList from './DashboardCoursesList';

const DashboardCoursesPage = () => {
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6">
      {/* 검색/필터 바 */}
      <SearchBar />

      {/* 강좌 목록 */}
      <DashboardCoursesList />
    </div>
  );
};

export default DashboardCoursesPage;
