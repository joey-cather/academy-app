import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { TestProviders } from '@/src/test/renderWithProviders';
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
    await waitFor(() => expect(result.current.me?.id).toBe(id));

    await act(async () => {
      await result.current.logout();
    });
    expect(useAuthStore.getState().accessToken).toBeNull();
    await waitFor(() => expect(result.current.me).toBeNull());
  });

  it('로그인 전 사용자 조회가 늦어져도 새 토큰으로 사용자 정보를 조회한다', async () => {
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
