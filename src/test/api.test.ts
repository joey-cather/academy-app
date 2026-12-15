import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { useCourseQuery } from '@/src/features/course/api/useCourseDetailquery';
import { courses } from '@/src/mocks/data/courses';
import { server } from '@/src/mocks/server';
import { TestProviders } from './renderWithProviders';

const course = courses[0];

function renderCourseQuery() {
  return renderHook(() => useCourseQuery(String(course.id)), {
    wrapper: TestProviders,
  });
}

it('테스트별 MSW 응답의 오류 메시지를 조회 훅에 전달한다', async () => {
  server.use(
    http.get('/api/courses/:courseId', () =>
      HttpResponse.json({ message: '강의 조회 실패' }, { status: 500 })
    )
  );

  const { result } = renderCourseQuery();

  await waitFor(() =>
    expect(result.current.error?.message).toBe('강의 조회 실패')
  );
});

it('기본 MSW 핸들러로 강의를 조회한다', async () => {
  const { result } = renderCourseQuery();

  await waitFor(() => expect(result.current.data).toEqual(course));
});
