import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardRouteLayout from '@/src/app/(private)/dashboard/layout';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import { getDashboardData } from '../api/dashboard.api';
import DashboardCoursesPage from './DashboardCoursesPage';

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const activeCourse = '기초 과학 원리';
const completedCourse = 'JavaScript 기초';

beforeEach(() => {
  // 5번 사용자의 수강 내역 ID(9, 10)는 강의 ID(1, 5)와 다르다.
  useAuthStore.getState().setAccessToken('valid-access-token-5');
});

function renderDashboardCoursesPage() {
  renderWithProviders(
    <DashboardRouteLayout>
      <DashboardCoursesPage />
    </DashboardRouteLayout>
  );
}

async function renderCourses() {
  renderDashboardCoursesPage();
  await screen.findByText(activeCourse);
}

function selectOption(label: string, option: string) {
  const select = screen.getByRole('combobox', { name: label });
  const value = within(select)
    .getByRole('option', { name: option })
    .getAttribute('value');
  fireEvent.change(select, { target: { value } });
}

describe('수강 관리', () => {
  it('본인의 수강 내역과 강의 상세 링크를 최신 수강 시작일 순으로 표시한다', async () => {
    await renderCourses();

    const links = within(screen.getByRole('main')).getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', '/courses/5');
    expect(links[0]).toHaveTextContent(activeCourse);
    expect(links[1]).toHaveAttribute('href', '/courses/1');
    expect(links[1]).toHaveTextContent(completedCourse);
  });

  it('강의명은 대소문자 구분 없이 검색하고 강사명으로도 검색한다', async () => {
    await renderCourses();
    const search = screen.getByRole('textbox', { name: '수강 강좌 검색' });

    fireEvent.change(search, { target: { value: 'jAvAsCrIpT' } });
    expect(screen.getByText(completedCourse)).toBeVisible();
    expect(screen.queryByText(activeCourse)).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: '박민수' } });
    expect(screen.getByText(activeCourse)).toBeVisible();
    expect(screen.queryByText(completedCourse)).not.toBeInTheDocument();
  });

  it('수강 상태와 카테고리를 함께 적용하고 조건을 해제하면 결과를 복원한다', async () => {
    await renderCourses();
    selectOption('수강 상태', '수강 중');
    expect(screen.getByText(activeCourse)).toBeVisible();
    expect(screen.queryByText(completedCourse)).not.toBeInTheDocument();

    selectOption('강좌 카테고리', '코딩');
    expect(screen.getByText('검색된 강좌가 없습니다.')).toBeVisible();

    selectOption('수강 상태', '상태 전체');
    expect(screen.getByText(completedCourse)).toBeVisible();
    expect(screen.queryByText(activeCourse)).not.toBeInTheDocument();

    selectOption('강좌 카테고리', '카테고리 전체');
    expect(screen.getByText(activeCourse)).toBeVisible();
    expect(screen.getByText(completedCourse)).toBeVisible();
  });

  it('수강 내역 조회 실패를 빈 검색 결과와 구분한다', async () => {
    server.use(
      http.get('/api/dashboard', () => new HttpResponse(null, { status: 503 }))
    );
    renderDashboardCoursesPage();

    expect(await screen.findByText('오류 발생')).toBeVisible();
    expect(
      screen.queryByText('검색된 강좌가 없습니다.')
    ).not.toBeInTheDocument();
  });
});

describe('수강 취소', () => {
  const question = '수강을 취소하시겠습니까?';

  function openConfirmation() {
    const card = screen.getByRole('link', { name: /기초 과학 원리/ });
    fireEvent.click(within(card).getByRole('button', { name: '수강 취소' }));
    const dialog = screen.getByText(question).parentElement;
    if (!dialog) throw new Error('수강 취소 확인 창을 찾을 수 없습니다.');
    return within(dialog);
  }

  it('확인 창을 취소하면 삭제 요청 없이 기존 수강 내역을 유지한다', async () => {
    const cancel = vi.fn(() => HttpResponse.error());
    server.use(http.post('/api/dashboard/delete/enrollment', cancel));
    await renderCourses();

    const dialog = openConfirmation();
    await act(async () => {
      fireEvent.click(dialog.getByRole('button', { name: '취소' }));
    });

    expect(screen.queryByText(question)).not.toBeInTheDocument();
    expect(cancel).not.toHaveBeenCalled();
    expect(screen.getByText(activeCourse)).toBeVisible();
  });

  it('확인하면 선택한 수강 내역만 화면과 서버 목록에서 제거한다', async () => {
    await renderCourses();
    const dialog = openConfirmation();
    fireEvent.click(dialog.getByRole('button', { name: '확인' }));

    await waitFor(() =>
      expect(screen.queryByText(activeCourse)).not.toBeInTheDocument()
    );
    expect(screen.getByText(completedCourse)).toBeVisible();
    const remaining = await getDashboardData();
    expect(remaining.map((item) => item.course.title)).toEqual([
      completedCourse,
    ]);
  });

  it('취소 요청에 실패하면 오류를 표시하고 다시 시도할 수 있다', async () => {
    server.use(
      http.post(
        '/api/dashboard/delete/enrollment',
        () =>
          HttpResponse.json(
            { message: '수강 취소에 실패했습니다.' },
            { status: 503 }
          ),
        { once: true }
      )
    );
    await renderCourses();
    fireEvent.click(openConfirmation().getByRole('button', { name: '확인' }));

    expect(await screen.findByText('수강 취소에 실패했습니다.')).toBeVisible();
    expect(screen.getByText(activeCourse)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '확인' }));

    fireEvent.click(openConfirmation().getByRole('button', { name: '확인' }));
    await waitFor(() =>
      expect(screen.queryByText(activeCourse)).not.toBeInTheDocument()
    );
    expect(screen.getByText(completedCourse)).toBeVisible();
  });
});
