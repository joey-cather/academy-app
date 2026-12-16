import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import { server } from '@/src/mocks/server';
import { TestProviders } from '@/src/test/renderWithProviders';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { useSession } from './useSession';

it('사용자 확인 중에는 비로그인으로 판정하지 않는다', async () => {
  const meRequest = vi.fn();
  server.use(
    http.get('/api/me', () => {
      meRequest();
      return new HttpResponse(null, { status: 401 });
    })
  );
  const { result } = renderHook(useSession, { wrapper: TestProviders });
  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('anonymous'));
  expect(meRequest).not.toHaveBeenCalled();
});

it('사용자 조회에 성공하면 인증 상태와 사용자 정보를 반환한다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-1');
  const { result } = renderHook(useSession, { wrapper: TestProviders });
  await waitFor(() => expect(result.current.status).toBe('authenticated'));
  expect(result.current.user?.id).toBe(1);
});

it('서버 장애를 비로그인 상태와 구분한다', async () => {
  useAuthStore.getState().setAccessToken('valid-access-token-1');
  server.use(
    http.get('/api/me', () => new HttpResponse(null, { status: 503 }))
  );
  const { result } = renderHook(useSession, { wrapper: TestProviders });
  await waitFor(() => expect(result.current.status).toBe('error'));
});
