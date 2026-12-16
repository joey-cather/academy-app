import { AxiosError, CanceledError } from 'axios';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { useSession } from '@/src/features/auth/hooks/useSession';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { queryClient } from '@/src/shared/api/queryClient';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { TestProviders } from '@/src/test/renderWithProviders';
import { ApiError, apiGet, apiPost } from './apiClient';
import { axiosInstance } from './axios';

const endpoint = '/api/test';

describe.each([
  { method: 'GET', send: () => apiGet('/test') },
  { method: 'POST', send: () => apiPost('/test', { id: 1 }) },
])('$method 오류 처리', ({ send }) => {
  it('서버 메시지와 실제 HTTP 상태 코드를 보존한다', async () => {
    server.use(
      http.all(endpoint, () =>
        HttpResponse.json(
          { message: '접근할 수 없습니다.', statusCode: 500 },
          { status: 403 }
        )
      )
    );

    const result = send();
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      message: '접근할 수 없습니다.',
      statusCode: 403,
    });
  });

  it('오류 응답 본문이 비어 있으면 상태 코드로 안내한다', async () => {
    server.use(
      http.all(endpoint, () => new HttpResponse(null, { status: 502 }))
    );

    await expect(send()).rejects.toMatchObject({
      message: 'API Error: 502',
      statusCode: 502,
    });
  });

  it('서버 메시지가 문자열이 아니면 상태 코드로 안내한다', async () => {
    server.use(
      http.all(endpoint, () =>
        HttpResponse.json({ message: { detail: 'invalid' } }, { status: 400 })
      )
    );

    await expect(send()).rejects.toMatchObject({
      message: 'API Error: 400',
      statusCode: 400,
    });
  });

  it('네트워크 오류에는 HTTP 상태 코드를 부여하지 않는다', async () => {
    server.use(http.all(endpoint, () => HttpResponse.error()));

    await expect(send()).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Network error',
      statusCode: undefined,
    });
  });
});

describe('요청 중 발생한 기타 오류', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    new CanceledError('취소'),
    new AxiosError('잘못된 설정', 'ERR_BAD_OPTION'),
    new TypeError('잘못된 입력'),
  ])('%s 오류는 네트워크 오류로 변환하지 않는다', async (error) => {
    vi.spyOn(axiosInstance, 'request').mockRejectedValueOnce(error);

    await expect(apiGet('/test')).rejects.toBe(error);
  });
});

describe('인증 API의 401 응답', () => {
  it('인증 요청이 거부되면 세션과 사용자별 캐시를 지운다', async () => {
    const token = `valid-access-token-${users[0].id}`;
    useAuthStore.getState().setAccessToken(token);
    queryClient.setQueryData(authKeys.me, users[0]);
    queryClient.setQueryData(dashboardKeys.byUser(users[0].id), []);
    const { result } = renderHook(useSession, { wrapper: TestProviders });
    expect(result.current.status).toBe('authenticated');
    server.use(
      http.get(endpoint, () => new HttpResponse(null, { status: 401 }))
    );

    await act(async () => {
      await expect(apiGet('/test')).rejects.toMatchObject({ statusCode: 401 });
    });

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(sessionStorage.getItem('academy-access-token')).toBeNull();
    await waitFor(() => expect(result.current.status).toBe('anonymous'));
    await waitFor(() =>
      expect(
        queryClient.getQueryData(dashboardKeys.byUser(users[0].id))
      ).toBeUndefined()
    );
    expect(queryClient.getQueryData(authKeys.me)).toBeNull();
  });

  it('로그인 요청의 401은 현재 세션을 지우지 않는다', async () => {
    const token = `valid-access-token-${users[0].id}`;
    useAuthStore.getState().setAccessToken(token);
    server.use(
      http.post('/api/login', () => new HttpResponse(null, { status: 401 }))
    );

    await expect(apiPost('/login', {})).rejects.toMatchObject({
      statusCode: 401,
    });
    expect(useAuthStore.getState().accessToken).toBe(token);
  });

  it('이전 요청의 늦은 401은 새 세션을 지우지 않는다', async () => {
    const oldToken = `valid-access-token-${users[0].id}`;
    const newToken = `valid-access-token-${users[1].id}`;
    useAuthStore.getState().setAccessToken(oldToken);
    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    server.use(
      http.get(endpoint, async () => {
        started.resolve();
        await release.promise;
        return new HttpResponse(null, { status: 401 });
      })
    );

    const request = apiGet('/test');
    try {
      await started.promise;
      useAuthStore.getState().setAccessToken(newToken);
    } finally {
      release.resolve();
    }
    await expect(request).rejects.toMatchObject({ statusCode: 401 });
    expect(useAuthStore.getState().accessToken).toBe(newToken);
  });
});
