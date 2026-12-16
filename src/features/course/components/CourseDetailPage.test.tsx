import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { getDashboardData } from '@/src/features/dashboard/api/dashboard.api';
import { courses, curriculum, reviews } from '@/src/mocks/data/courses';
import { server } from '@/src/mocks/server';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { queryClient } from '@/src/shared/api/queryClient';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import CourseDetailPage from './CourseDetailPage';

function renderDetail(courseId: number) {
  return renderWithProviders(<CourseDetailPage courseId={String(courseId)} />);
}

function getSection(name: string) {
  const section = screen.getByRole('heading', { name }).closest('section');
  if (!section) throw new Error(`${name} 영역을 찾을 수 없습니다.`);
  return within(section);
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('강의 상세', () => {
  it('비로그인 상태에서 강의 정보와 목록 링크를 표시하고 수강 신청 버튼은 숨긴다', async () => {
    const course = courses[0];
    renderDetail(course.id);
    expect(screen.getByText('로딩 중...')).toBeVisible();

    expect(
      await screen.findByRole('heading', { name: course.title })
    ).toBeVisible();
    expect(screen.getByText(course.description)).toBeVisible();
    expect(screen.getByRole('img', { name: course.title })).toHaveAttribute(
      'loading',
      'eager'
    );
    expect(screen.getByRole('img', { name: course.title })).toHaveAttribute(
      'fetchpriority',
      'high'
    );
    expect(
      screen.getByRole('link', { name: /강좌 목록으로 돌아가기/ })
    ).toHaveAttribute('href', '/courses');
    await waitFor(() =>
      expect(queryClient.getQueryData(authKeys.me)).toBeNull()
    );
    expect(
      screen.queryByRole('button', { name: '수강 신청' })
    ).not.toBeInTheDocument();
  });

  it('커리큘럼과 후기를 두 개씩 보여주고 각 더 보기 버튼은 해당 목록만 펼친다', async () => {
    const course = courses[0];
    const lessons = curriculum.filter((item) => item.courseId === course.id);
    const feedback = reviews.filter((item) => item.courseId === course.id);
    renderDetail(course.id);
    await screen.findByRole('heading', { name: course.title });

    const lessonList = getSection('커리큘럼');
    const reviewList = getSection('수강 후기');
    expect(lessonList.getAllByRole('listitem')).toHaveLength(2);
    expect(reviewList.getAllByRole('listitem')).toHaveLength(2);

    fireEvent.click(lessonList.getByRole('button', { name: '더 보기' }));
    for (const lesson of lessons) {
      expect(lessonList.getByText(lesson.title)).toBeVisible();
    }
    expect(reviewList.getAllByRole('listitem')).toHaveLength(2);

    fireEvent.click(reviewList.getByRole('button', { name: '더 보기' }));
    for (const review of feedback) {
      expect(reviewList.getByText(review.content)).toBeVisible();
    }
    expect(
      screen.queryByRole('button', { name: '더 보기' })
    ).not.toBeInTheDocument();
  });

  it('커리큘럼과 후기가 없으면 각 영역에 빈 목록 안내를 표시한다', async () => {
    renderDetail(6);

    expect(await screen.findByText('커리큘럼이 없습니다.')).toBeVisible();
    expect(screen.getByText('수강 후기가 없습니다.')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '더 보기' })
    ).not.toBeInTheDocument();
  });

  it('존재하지 않는 강의는 목록으로 돌아갈 수 있게 안내한다', async () => {
    renderDetail(99999);

    expect(await screen.findByText('강좌를 찾을 수 없습니다.')).toBeVisible();
    expect(
      screen.getByRole('link', { name: '강좌 목록으로 돌아가기' })
    ).toHaveAttribute('href', '/courses');
    expect(screen.queryByText('로딩 중...')).not.toBeInTheDocument();
  });

  it('일시적인 강좌 조회 실패는 없는 강좌와 구분한다', async () => {
    server.use(
      http.get('/api/courses/1', () => new HttpResponse(null, { status: 503 }))
    );
    renderDetail(1);

    expect(
      await screen.findByText('강좌 정보를 불러올 수 없습니다.')
    ).toBeVisible();
    expect(screen.queryByText('강좌를 찾을 수 없습니다.')).toBeNull();
  });
});

describe('수강 신청', () => {
  // 기본 MSW 데이터에서 1번 사용자는 1, 2번 강의만 수강 중이다.
  const userId = 1;
  const newCourseId = 3;
  const dashboard = {
    queryKey: dashboardKeys.byUser(userId),
    queryFn: getDashboardData,
  };

  beforeEach(() => {
    useAuthStore.getState().setAccessToken(`valid-access-token-${userId}`);
  });

  async function openConfirmation(courseId: number) {
    renderDetail(courseId);
    fireEvent.click(await screen.findByRole('button', { name: '수강 신청' }));
    expect(screen.getByText('수강을 신청하시겠습니까?')).toBeVisible();
  }

  it('확인 창에서 취소하면 신청 요청을 보내지 않는다', async () => {
    const enroll = vi.fn(() => HttpResponse.error());
    server.use(http.post('/api/courses/create/enrollment', enroll));

    await openConfirmation(newCourseId);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '취소' }));
    });

    expect(
      screen.queryByText('수강을 신청하시겠습니까?')
    ).not.toBeInTheDocument();
    expect(enroll).not.toHaveBeenCalled();
  });

  it('확인하면 대시보드 캐시를 무효화하고 신청한 강의를 한 건 추가한다', async () => {
    const otherUserKey = dashboardKeys.byUser(2);
    queryClient.setQueryData(otherUserKey, []);
    const before = await queryClient.fetchQuery(dashboard);
    await openConfirmation(newCourseId);
    fireEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(
      await screen.findByText('수강 신청이 완료되었습니다.')
    ).toBeVisible();
    expect(queryClient.getQueryState(dashboard.queryKey)?.isInvalidated).toBe(
      true
    );
    expect(queryClient.getQueryState(otherUserKey)?.isInvalidated).toBe(false);
    const after = await queryClient.fetchQuery(dashboard);
    expect(after).toHaveLength(before.length + 1);
    expect(after).toContainEqual(
      expect.objectContaining({
        userId,
        courseId: newCourseId,
        status: 'active',
        progress: 0,
      })
    );
  });

  it('다른 강의로 이동하면 새로 표시된 강의에 신청한다', async () => {
    const { rerender } = renderDetail(1);
    await screen.findByRole('button', { name: '수강 신청' });

    rerender(<CourseDetailPage courseId={String(newCourseId)} />);
    fireEvent.click(await screen.findByRole('button', { name: '수강 신청' }));
    fireEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(
      await screen.findByText('수강 신청이 완료되었습니다.')
    ).toBeVisible();
    expect(await getDashboardData()).toContainEqual(
      expect.objectContaining({ courseId: newCourseId })
    );
  });

  it('이미 수강 중인 강의는 중복 신청 안내를 표시하고 수강 내역을 유지한다', async () => {
    const before = await getDashboardData();
    await openConfirmation(1);
    fireEvent.click(screen.getByRole('button', { name: '확인' }));

    expect(await screen.findByText('이미 수강 중입니다.')).toBeVisible();
    expect(await getDashboardData()).toEqual(before);
  });

  it('서버 오류 안내를 닫은 후 같은 화면에서 다시 신청할 수 있다', async () => {
    server.use(
      http.post(
        '/api/courses/create/enrollment',
        () =>
          HttpResponse.json(
            { message: '잠시 후 다시 신청해 주세요.' },
            { status: 503 }
          ),
        { once: true }
      )
    );
    await openConfirmation(newCourseId);
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(
      await screen.findByText('잠시 후 다시 신청해 주세요.')
    ).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    fireEvent.click(screen.getByRole('button', { name: '수강 신청' }));
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(
      await screen.findByText('수강 신청이 완료되었습니다.')
    ).toBeVisible();
  });
});
