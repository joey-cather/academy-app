'use client';

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { queryPolicy } from '@/src/shared/api/queryPolicy';
import type { CourseFilters } from '../types/type';
import {
  getCourse,
  getCurriculum,
  getMajorCourses,
  getPaginatedCourses,
  getReviews,
} from './course.api';
import { courseKeys } from './course.keys';

export const useMajorCoursesQuery = () =>
  useQuery({
    ...queryPolicy.catalog,
    queryKey: courseKeys.major,
    queryFn: getMajorCourses,
  });

export const usePaginatedCoursesQuery = (filters: CourseFilters) => {
  const params = { ...filters, pageSize: 20 };

  return useInfiniteQuery({
    ...queryPolicy.courseList,
    queryKey: courseKeys.list(params),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getPaginatedCourses({ ...params, page: pageParam }),
    getNextPageParam: ({ page, totalPages }) =>
      page < totalPages ? page + 1 : undefined,
    placeholderData: keepPreviousData,
  });
};

export const useCourseQuery = (courseId: string) =>
  useQuery({
    ...queryPolicy.catalog,
    queryKey: courseKeys.detail(courseId),
    queryFn: () => getCourse(courseId),
  });

export const useCurriculumQuery = (courseId: string) =>
  useQuery({
    ...queryPolicy.catalog,
    queryKey: courseKeys.curriculum(courseId),
    queryFn: () => getCurriculum(courseId),
  });

export const useReviewsQuery = (courseId: string) =>
  useQuery({
    queryKey: courseKeys.reviews(courseId),
    queryFn: () => getReviews(courseId),
  });
