import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import PrivateLayout from '@/src/app/(private)/layout';
import DashboardRouteLayout from '@/src/app/(private)/dashboard/layout';
import LoginPage from '@/src/features/auth/components/LoginPage';
import DashboardPage from '@/src/features/dashboard/components/DashboardPage';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { queryClient } from '@/src/shared/api/queryClient';
import Header from '@/src/shared/components/Header';
import {
  restoreAuthSession,
  useAuthStore,
} from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from './renderWithProviders';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => router,
}));

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
});

function privatePage() {
  return (
    <>
      <Header />
      <PrivateLayout>
        <DashboardRouteLayout>
          <DashboardPage />
        </DashboardRouteLayout>
      </PrivateLayout>
    </>
  );
}

it('비로그인 접근부터 로그인, 새로고침 복원, 로그아웃까지 세션을 연결한다', async () => {
  const user = users[0];
  const view = renderWithProviders(privatePage());

  expect(await screen.findByText('로그인이 필요합니다.')).toBeVisible();
  expect(screen.queryByText(`${user.name}님, 환영합니다!`)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '확인' }));
  expect(router.push).toHaveBeenCalledWith('/login');

  view.rerender(
    <>
      <Header />
      <LoginPage />
    </>
  );
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: user.email },
  });
  const password = view.container.querySelector('input[type="password"]');
  if (!password) throw new Error('비밀번호 입력란을 찾을 수 없습니다.');
  fireEvent.change(password, { target: { value: user.password } });
  fireEvent.click(screen.getByRole('button', { name: '로그인' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));

  view.rerender(privatePage());
  expect(await screen.findByText(`${user.name}님, 환영합니다!`)).toBeVisible();
  await screen.findByRole('heading', { name: '진도 요약' });
  expect(queryClient.getQueryData(dashboardKeys.byUser(user.id))).toBeDefined();

  view.unmount();
  useAuthStore.setState({ accessToken: null });
  queryClient.clear();
  restoreAuthSession();
  expect(useAuthStore.getState().accessToken).toBe(
    `valid-access-token-${user.id}`
  );
  const restored = renderWithProviders(privatePage());
  expect(await screen.findByText(`${user.name}님, 환영합니다!`)).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: '로그아웃' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  expect(useAuthStore.getState().accessToken).toBeNull();
  expect(sessionStorage.getItem('academy-access-token')).toBeNull();
  expect(
    queryClient.getQueryData(dashboardKeys.byUser(user.id))
  ).toBeUndefined();
  expect(await screen.findByText('로그인이 필요합니다.')).toBeVisible();
  restored.unmount();
});

it('대시보드 요청의 401이 세션을 종료하고 비공개 화면을 가린다', async () => {
  const user = users[0];
  useAuthStore.getState().setAccessToken(`valid-access-token-${user.id}`);
  server.use(
    http.get('/api/dashboard', () => new HttpResponse(null, { status: 401 }))
  );

  renderWithProviders(privatePage());

  expect(await screen.findByText('로그인이 필요합니다.')).toBeVisible();
  expect(screen.queryByText(`${user.name}님, 환영합니다!`)).toBeNull();
  expect(useAuthStore.getState().accessToken).toBeNull();
  expect(sessionStorage.getItem('academy-access-token')).toBeNull();
});
