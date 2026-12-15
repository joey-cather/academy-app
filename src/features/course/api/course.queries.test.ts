import { renderHook, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { queryClient } from '@/src/shared/api/queryClient';
import { TestProviders } from '@/src/test/renderWithProviders';
import type { CourseFilters } from '../types/type';
import { courseKeys } from './course.keys';
import {
  useCourseQuery,
  useCurriculumQuery,
  useMajorCoursesQuery,
  usePaginatedCoursesQuery,
  useReviewsQuery,
} from './course.queries';

it('검색어와 카테고리별로 결과를 구분하고 이전 조건의 캐시를 재사용한다', async () => {
  const initialProps: CourseFilters = { keyword: '기초', category: 'coding' };
  const { result, rerender } = renderHook(
    (filters: CourseFilters) => usePaginatedCoursesQuery(filters),
    { initialProps, wrapper: TestProviders }
  );
  const titles = () =>
    result.current.data?.pages[0].items.map((item) => item.title);

  await waitFor(() => expect(titles()).toEqual(['JavaScript 기초']));
  const original = result.current.data;

  rerender({ keyword: '기초', category: 'english' });
  await waitFor(() => expect(titles()).toEqual(['기초 영어 회화']));

  rerender({ keyword: 'React', category: 'english' });
  await waitFor(() => expect(titles()).toEqual([]));

  rerender(initialProps);
  expect(result.current.isPlaceholderData).toBe(false);
  expect(result.current.data).toBe(original);
});

it('강의별로 상세, 커리큘럼, 후기 캐시를 묶고 다른 강의와 주요 강좌는 유지한다', async () => {
  const { result, rerender, unmount } = renderHook(
    (id: string) => ({
      major: useMajorCoursesQuery(),
      detail: useCourseQuery(id),
      curriculum: useCurriculumQuery(id),
      reviews: useReviewsQuery(id),
    }),
    { initialProps: '1', wrapper: TestProviders }
  );

  await waitFor(() => {
    expect(result.current.major.data).toHaveLength(3);
    expect(result.current.detail.data?.id).toBe(1);
    expect(result.current.curriculum.data?.[0].courseId).toBe(1);
    expect(result.current.reviews.data?.[0].courseId).toBe(1);
  });
  rerender('2');
  await waitFor(() => {
    expect(result.current.detail.data?.id).toBe(2);
    expect(result.current.curriculum.data?.[0].courseId).toBe(2);
    expect(result.current.reviews.data?.[0].courseId).toBe(2);
  });
  unmount();

  await queryClient.invalidateQueries({ queryKey: courseKeys.detail('1') });

  for (const key of [
    courseKeys.detail,
    courseKeys.curriculum,
    courseKeys.reviews,
  ]) {
    expect(queryClient.getQueryState(key('1'))?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(key('2'))?.isInvalidated).toBe(false);
  }
  expect(queryClient.getQueryState(courseKeys.major)?.isInvalidated).toBe(
    false
  );
});
