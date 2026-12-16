import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, expect, it, vi } from 'vitest';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '../hooks/useAuthStore';
import { apiGet } from './apiClient';

const startWorker = vi.hoisted(() => vi.fn());
vi.mock('@/src/mocks/browser', () => ({ worker: { start: startWorker } }));

afterEach(() => vi.unstubAllEnvs());

it('MSW 시작과 세션 복원 뒤에 첫 API 요청을 보낸다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  const workerReady = Promise.withResolvers<void>();
  startWorker.mockReturnValue(workerReady.promise);
  sessionStorage.setItem('academy-access-token', 'valid-access-token-1');
  const authorization = Promise.withResolvers<string | null>();
  const handleRequest = vi.fn(({ request }: { request: Request }) => {
    authorization.resolve(request.headers.get('Authorization'));
    return HttpResponse.json({ data: { ok: true } });
  });
  server.use(http.get('/api/test', handleRequest));

  const request = apiGet('/test');
  try {
    await waitFor(() => expect(startWorker).toHaveBeenCalledOnce());
    expect(handleRequest).not.toHaveBeenCalled();
  } finally {
    workerReady.resolve();
  }
  await request;

  expect(await authorization.promise).toBe('Bearer valid-access-token-1');
  expect(useAuthStore.getState().accessToken).toBe('valid-access-token-1');
});
