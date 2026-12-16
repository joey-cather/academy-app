import CourseFilter from './CourseFilter';
import CoursesList from './CoursesList';
import CourseSearch from './CourseSearch';
import type { Course, CourseFilters } from '../types/type';
import type { PaginatedResponse } from '@/src/shared/types/type';

export default function CoursesPage({
  initialPage,
  initialFilters,
}: {
  initialPage?: PaginatedResponse<Course> | null;
  initialFilters?: CourseFilters;
}) {
  return (
    <>
      <CourseFilter />
      <CourseSearch />
      <CoursesList initialPage={initialPage} initialFilters={initialFilters} />
    </>
  );
}
