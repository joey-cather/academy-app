'use client';

import { usePaginatedCoursesQuery } from '../api/course.queries';
import { useSearchParams } from 'next/navigation';
import CourseCard from './CourseCard';
import { isCourseCategory } from '../types/type';
import { useEffect } from 'react';
import StatusMessage from '@/src/shared/components/StatusMessage';
import type { Course, CourseFilters } from '../types/type';
import type { PaginatedResponse } from '@/src/shared/types/type';

const CoursesList = ({
  initialPage,
  initialFilters,
}: {
  initialPage?: PaginatedResponse<Course> | null;
  initialFilters?: CourseFilters;
}) => {
  const searchParams = useSearchParams();

  const rawCategory = searchParams.get('category');

  const category =
    rawCategory && isCourseCategory(rawCategory) ? rawCategory : undefined;

  const rawKeyword = searchParams.get('keyword');

  const keyword = rawKeyword ? rawKeyword : undefined;

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePaginatedCoursesQuery(
    { category, keyword },
    category === initialFilters?.category && keyword === initialFilters?.keyword
      ? (initialPage ?? undefined)
      : undefined
  );

  const courses = data?.pages.flatMap((page) => page.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;

    const handleScroll = () => {
      const nearBottom =
        window.innerHeight + document.documentElement.scrollTop >=
        document.documentElement.offsetHeight - 50;
      if (nearBottom) {
        fetchNextPage();
      }
    };

    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading)
    return <StatusMessage kind="loading">로딩 중...</StatusMessage>;
  if (isError)
    return (
      <StatusMessage kind="error">강좌를 불러올 수 없습니다.</StatusMessage>
    );

  if (!courses?.length)
    return <StatusMessage kind="empty">검색 결과가 없습니다.</StatusMessage>;

  return (
    <div>
      <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg shadow-md mb-6">
        <div className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
          {total}개의 강좌가 검색되었습니다.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course, index) => (
          <CourseCard key={course.id} course={course} isFirst={index === 0} />
        ))}
      </div>

      {isFetchingNextPage && (
        <StatusMessage kind="loading">강좌를 더 불러오는 중...</StatusMessage>
      )}
    </div>
  );
};

export default CoursesList;
