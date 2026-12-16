import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { courseKeys } from '@/src/features/course/api/course.keys';
import { queryClient } from '@/src/shared/api/queryClient';
import {
  restoreAuthSession,
  useAuthStore,
} from '@/src/shared/hooks/useAuthStore';
import { TestProviders } from '@/src/test/renderWithProviders';
import { useSession } from '../hooks/useSession';
import { useLoginMutation, useLogoutMutation } from './auth.mutations';
import { useMeQuery } from './auth.queries';

const { id, email, password } = users[0];

function renderSession() {
  return renderHook(
    () => ({
      me: useMeQuery().data,
      login: useLoginMutation().mutateAsync,
      logout: useLogoutMutation().mutateAsync,
    }),
    { wrapper: TestProviders }
  );
}

describe('인증 상태와 사용자 정보 갱신', () => {
  it('로그인과 로그아웃 후 현재 사용자 정보를 다시 조회한다', async () => {
    const { result } = renderSession();
    await waitFor(() => expect(result.current.me).toBeNull());

    await act(async () => {
      await result.current.login({ email, password });
    });
    expect(sessionStorage.getItem('academy-access-token')).toBe(
      `valid-access-token-${id}`
    );
    await waitFor(() => expect(result.current.me?.id).toBe(id));
    queryClient.setQueryData(dashboardKeys.byUser(id), []);
    queryClient.setQueryData(dashboardKeys.byUser(users[1].id), []);
    queryClient.setQueryData(courseKeys.detail('1'), { title: '공개 강의' });

    await act(async () => {
      await result.current.logout();
    });
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(sessionStorage.getItem('academy-access-token')).toBeNull();
    expect(queryClient.getQueryData(dashboardKeys.byUser(id))).toBeUndefined();
    expect(
      queryClient.getQueryData(dashboardKeys.byUser(users[1].id))
    ).toBeUndefined();
    expect(queryClient.getQueryData(courseKeys.detail('1'))).toEqual({
      title: '공개 강의',
    });
    await waitFor(() => expect(result.current.me).toBeNull());
  });

  it('로그아웃 전에 시작한 대시보드 조회가 뒤늦게 끝나도 캐시를 되살리지 않는다', async () => {
    useAuthStore.getState().setAccessToken(`valid-access-token-${id}`);
    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const dashboardKey = dashboardKeys.byUser(id);
    const pendingQuery = queryClient
      .fetchQuery({
        queryKey: dashboardKey,
        queryFn: async () => {
          started.resolve();
          await release.promise;
          return [{ id: 1 }];
        },
      })
      .catch(() => undefined);

    try {
      await started.promise;
      const { result } = renderHook(useLogoutMutation, {
        wrapper: TestProviders,
      });
      await act(async () => {
        await result.current.mutateAsync();
      });
    } finally {
      release.resolve();
    }

    await pendingQuery;
    expect(queryClient.getQueryData(dashboardKey)).toBeUndefined();
  });

  it('다른 계정으로 로그인하면 이전 계정의 대시보드 캐시를 지운다', async () => {
    const previousUser = users[0];
    const nextUser = users[1];
    useAuthStore
      .getState()
      .setAccessToken(`valid-access-token-${previousUser.id}`);
    const { result } = renderSession();
    await waitFor(() => expect(result.current.me?.id).toBe(previousUser.id));
    queryClient.setQueryData(dashboardKeys.byUser(previousUser.id), []);

    await act(async () => {
      await result.current.login({
        email: nextUser.email,
        password: nextUser.password,
      });
    });

    expect(
      queryClient.getQueryData(dashboardKeys.byUser(previousUser.id))
    ).toBeUndefined();
    await waitFor(() => expect(result.current.me?.id).toBe(nextUser.id));
  });

  it('계정 전환 중에는 이전 사용자 정보를 표시하지 않는다', async () => {
    const previousUser = users[0];
    const nextUser = users[1];
    useAuthStore
      .getState()
      .setAccessToken(`valid-access-token-${previousUser.id}`);
    const { result } = renderHook(
      () => ({
        session: useSession(),
        login: useLoginMutation().mutateAsync,
      }),
      { wrapper: TestProviders }
    );
    await waitFor(() =>
      expect(result.current.session.user?.id).toBe(previousUser.id)
    );

    const releaseRequest = Promise.withResolvers<void>();
    const nextRequest = vi.fn(async () => {
      await releaseRequest.promise;
      return HttpResponse.json({ data: nextUser });
    });
    server.use(http.get('/api/me', nextRequest));

    try {
      await act(async () => {
        await result.current.login({
          email: nextUser.email,
          password: nextUser.password,
        });
      });
      await waitFor(() => expect(nextRequest).toHaveBeenCalledOnce());
      expect(result.current.session.status).toBe('loading');
      expect(result.current.session.user).toBeNull();
    } finally {
      releaseRequest.resolve();
    }
    await waitFor(() =>
      expect(result.current.session.user?.id).toBe(nextUser.id)
    );
  });

  it('새로고침 후 저장된 토큰으로 사용자 정보를 복원한다', async () => {
    useAuthStore.getState().setAccessToken(`valid-access-token-${id}`);
    useAuthStore.setState({ accessToken: null });

    restoreAuthSession();

    expect(useAuthStore.getState().accessToken).toBe(
      `valid-access-token-${id}`
    );
    const { result } = renderSession();
    await waitFor(() => expect(result.current.me?.id).toBe(id));
  });

  it('복원한 토큰이 유효하지 않으면 저장된 로그인 상태를 지운다', async () => {
    sessionStorage.setItem('academy-access-token', 'expired-token');
    restoreAuthSession();

    const { result } = renderSession();
    await waitFor(() => expect(result.current.me).toBeNull());
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(sessionStorage.getItem('academy-access-token')).toBeNull();
  });

  it('이전 토큰의 사용자 조회가 늦어져도 새 토큰으로 사용자 정보를 조회한다', async () => {
    useAuthStore.getState().setAccessToken('expired-token');
    const pending = Promise.withResolvers<void>();
    const initialRequest = vi.fn(async () => {
      await pending.promise;
      return new HttpResponse(null, { status: 401 });
    });
    server.use(http.get('/api/me', initialRequest, { once: true }));

    const { result } = renderSession();
    try {
      await waitFor(() => expect(initialRequest).toHaveBeenCalledOnce());
      await act(async () => {
        await result.current.login({ email, password });
      });
      await waitFor(() => expect(result.current.me?.id).toBe(id));
    } finally {
      pending.resolve();
    }
  });

  it('로그아웃이 거부되면 기존 토큰과 사용자를 유지한다', async () => {
    const token = `valid-access-token-${id}`;
    useAuthStore.getState().setAccessToken(token);
    server.use(
      http.post('/api/logout', () =>
        HttpResponse.json({ data: { success: false } })
      )
    );
    const { result } = renderSession();
    await waitFor(() => expect(result.current.me?.id).toBe(id));

    await act(async () => {
      await result.current.logout();
    });

    expect(useAuthStore.getState().accessToken).toBe(token);
    expect(result.current.me?.id).toBe(id);
  });
});
