import { fireEvent, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import PrivateLayout from './layout';

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => router.push.mockClear());

it('로그인 확인 전에는 비공개 페이지를 표시하지 않는다', async () => {
  renderWithProviders(
    <PrivateLayout>
      <div>비공개 콘텐츠</div>
    </PrivateLayout>
  );

  expect(screen.getByText('로딩 중...')).toBeVisible();
  expect(await screen.findByText('로그인이 필요합니다.')).toBeVisible();
  expect(screen.queryByText('비공개 콘텐츠')).not.toBeInTheDocument();
  expect(screen.getByText('먼저 로그인해 주세요.')).toBeVisible();
  expect(router.push).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: '확인' }));
  expect(router.push).toHaveBeenCalledExactlyOnceWith('/login');
});

it('로그인이 확인되면 비공개 페이지를 표시한다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-1');
  renderWithProviders(
    <PrivateLayout>
      <div>비공개 콘텐츠</div>
    </PrivateLayout>
  );

  expect(await screen.findByText('비공개 콘텐츠')).toBeVisible();
  expect(router.push).not.toHaveBeenCalled();
});

it('사용자 조회 오류를 비로그인 상태와 구분한다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-1');
  server.use(
    http.get('/api/me', () => new HttpResponse(null, { status: 503 }))
  );
  renderWithProviders(
    <PrivateLayout>
      <div>비공개 콘텐츠</div>
    </PrivateLayout>
  );

  expect(await screen.findByText('오류 발생')).toBeVisible();
  expect(screen.queryByText('먼저 로그인해 주세요.')).not.toBeInTheDocument();
  expect(screen.queryByText('비공개 콘텐츠')).not.toBeInTheDocument();
  expect(router.push).not.toHaveBeenCalled();
});
