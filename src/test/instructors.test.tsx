import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Home from '@/src/app/page';
import InstructorsRoute from '@/src/app/(public)/instructors/page';
import { instructorKeys } from '@/src/features/instructor/api/instructor.keys';
import InstructorsPage from '@/src/features/instructor/components/InstructorsPage';
import { courseKeys } from '@/src/features/course/api/course.keys';
import type { CourseWithInstructor } from '@/src/features/course/types/type';
import type { Instructor } from '@/src/features/instructor/types/type';
import { instructors } from '@/src/mocks/data/instructors';
import { server } from '@/src/mocks/server';
import { queryClient } from '@/src/shared/api/queryClient';
import { renderWithProviders } from './renderWithProviders';

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('홈의 주요 강사와 전체 강사 목록을 별도로 조회하고 캐시한다', async () => {
  const { rerender } = renderWithProviders(<Home />);
  expect(
    screen.getByRole('heading', { name: '학원 운영을 더 쉽고 간편하게' })
  ).toBeVisible();
  expect(screen.getAllByText('로딩 중...')).toHaveLength(2);
  await waitFor(() =>
    expect(queryClient.getQueryData(instructorKeys.major)).toHaveLength(4)
  );

  const major = queryClient.getQueryData<Instructor[]>(instructorKeys.major);
  expect(major).toHaveLength(4);
  for (const instructor of major ?? []) {
    expect(
      screen.getByRole('heading', { name: instructor.name })
    ).toBeVisible();
  }

  rerender(<InstructorsRoute />);
  expect(screen.getByRole('heading', { name: '강사 목록' })).toBeVisible();
  await screen.findByRole('heading', { name: instructors[0].name });

  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(
    instructors.length
  );
  expect(queryClient.getQueryData(instructorKeys.list)).toEqual(instructors);
  expect(queryClient.getQueryData(instructorKeys.major)).toBe(major);
  expect(
    queryClient.getQueriesData({ queryKey: instructorKeys.all })
  ).toHaveLength(2);
});

it('홈에서 강사 조회가 실패해도 주요 강좌는 표시한다', async () => {
  server.use(
    http.get('/api/instructors/major', () =>
      HttpResponse.json({ message: '조회 실패' }, { status: 503 })
    )
  );
  renderWithProviders(<Home />);

  expect(await screen.findByText('강사진을 불러올 수 없습니다.')).toBeVisible();
  await waitFor(() =>
    expect(queryClient.getQueryData(courseKeys.major)).toHaveLength(3)
  );
  const majorCourses = queryClient.getQueryData<CourseWithInstructor[]>(
    courseKeys.major
  );
  for (const course of majorCourses ?? []) {
    expect(screen.getByRole('heading', { name: course.title })).toBeVisible();
  }
});

it('홈의 주요 목록과 강사 목록이 비면 각각 안내한다', async () => {
  server.use(
    http.get('/api/courses/major', () => HttpResponse.json({ data: [] })),
    http.get('/api/instructors/major', () => HttpResponse.json({ data: [] })),
    http.get('/api/instructors', () => HttpResponse.json({ data: [] }))
  );
  const { rerender } = renderWithProviders(<Home />);

  expect(await screen.findByText('등록된 강좌가 없습니다.')).toBeVisible();
  expect(screen.getByText('등록된 강사가 없습니다.')).toBeVisible();

  rerender(<InstructorsRoute />);
  expect(screen.getByRole('heading', { name: '강사 목록' })).toBeVisible();
  expect(await screen.findByText('등록된 강사가 없습니다.')).toBeVisible();
});

it('강사 목록에서 이름, 소개, 전문 분야를 표시한다', async () => {
  renderWithProviders(<InstructorsPage />);
  expect(screen.getByText('로딩 중...')).toBeVisible();

  const instructor = instructors[0];
  const heading = await screen.findByRole('heading', { name: instructor.name });
  expect(heading).toBeVisible();
  if (!heading.parentElement) throw new Error('강사 카드를 찾을 수 없습니다.');
  const card = within(heading.parentElement);
  expect(card.getByText(instructor.bio)).toBeVisible();
  for (const specialty of instructor.specialties) {
    expect(card.getByText(specialty)).toBeVisible();
  }
});

it('강사 목록 조회에 실패하면 오류를 안내하고 주요 강사 캐시는 유지한다', async () => {
  const major = instructors.slice(0, 4);
  queryClient.setQueryData(instructorKeys.major, major);
  server.use(
    http.get('/api/instructors', () => new HttpResponse(null, { status: 503 }))
  );

  renderWithProviders(<InstructorsPage />);

  expect(
    await screen.findByText('강사 정보를 불러올 수 없습니다.')
  ).toBeVisible();
  expect(queryClient.getQueryData(instructorKeys.major)).toEqual(major);
});
