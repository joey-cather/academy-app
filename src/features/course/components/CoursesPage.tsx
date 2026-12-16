import CourseFilter from './CourseFilter';
import CoursesList from './CoursesList';
import CourseSearch from './CourseSearch';

export default function CoursesPage() {
  return (
    <>
      <CourseFilter />
      <CourseSearch />
      <CoursesList />
    </>
  );
}
