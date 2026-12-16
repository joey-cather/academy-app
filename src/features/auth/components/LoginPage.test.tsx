import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { queryClient } from '@/src/shared/api/queryClient';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import LoginPage from './LoginPage';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const user = users[0];

function renderLogin() {
  const { container } = renderWithProviders(<LoginPage />);
  const emailInput = screen.getByRole('textbox');
  const passwordInput = container.querySelector('input[type="password"]');
  if (!passwordInput) throw new Error('비밀번호 입력란을 찾을 수 없습니다.');
  const button = screen.getByRole('button', { name: '로그인' });

  const submit = (email: string, password: string) => {
    fireEvent.change(emailInput, { target: { value: email } });
    fireEvent.change(passwordInput, { target: { value: password } });
    fireEvent.click(button);
  };

  return { button, submit };
}

describe('로그인', () => {
  beforeEach(() => {
    router.replace.mockClear();
  });

  it('빈 폼을 제출하면 메일과 비밀번호 오류를 함께 표시한다', async () => {
    const { button } = renderLogin();
    fireEvent.click(button);

    expect(
      await screen.findByText('메일 형식이 올바르지 않아요.')
    ).toBeVisible();
    expect(
      screen.getByText('비밀번호는 최소 6자 이상이어야 합니다.')
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: '메일' })).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(
      screen.getByRole('textbox', { name: '메일' })
    ).toHaveAccessibleDescription('메일 형식이 올바르지 않아요.');
    expect(screen.getByLabelText('비밀번호')).toHaveAccessibleDescription(
      '비밀번호는 최소 6자 이상이어야 합니다.'
    );
  });

  it.each([
    [
      '메일 형식',
      'user@example',
      user.password,
      '메일 형식이 올바르지 않아요.',
    ],
    [
      '비밀번호 길이',
      user.email,
      '12345',
      '비밀번호는 최소 6자 이상이어야 합니다.',
    ],
  ])(
    '%s 검증에 실패하면 로그인 요청을 보내지 않는다',
    async (_, email, password, message) => {
      const login = vi.fn(() => HttpResponse.error());
      server.use(http.post('/api/login', login));
      const { submit } = renderLogin();

      submit(email, password);

      expect(await screen.findByText(message)).toBeVisible();
      expect(login).not.toHaveBeenCalled();
    }
  );

  it('성공하면 토큰을 저장하고 이전 사용자 캐시를 초기화한 뒤 홈으로 이동한다', async () => {
    queryClient.setQueryData(authKeys.me, null);
    const { submit } = renderLogin();

    submit(user.email, user.password);

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith('/')
    );
    expect(useAuthStore.getState().accessToken).toBe(
      `valid-access-token-${user.id}`
    );
    expect(queryClient.getQueryData(authKeys.me)).toBeUndefined();
  });

  it('비밀번호가 틀리면 안내를 표시하고 같은 화면에서 다시 로그인할 수 있다', async () => {
    const { submit } = renderLogin();
    submit(user.email, 'wrong-password');

    expect(
      await screen.findByText('이메일과 비밀번호를 다시 확인해주세요.')
    ).toBeVisible();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    submit(user.email, user.password);

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith('/')
    );
  });

  it('응답 대기 중에는 제출을 막고 서버 오류 후에는 다시 활성화한다', async () => {
    const pending = Promise.withResolvers<void>();
    const login = vi.fn(async () => {
      await pending.promise;
      return HttpResponse.json(
        { message: '서버 점검 중입니다.' },
        { status: 503 }
      );
    });
    server.use(http.post('/api/login', login));
    const { button, submit } = renderLogin();

    submit(user.email, user.password);
    try {
      await waitFor(() => expect(login).toHaveBeenCalledOnce());
      expect(button).toBeDisabled();
      fireEvent.click(button);
    } finally {
      pending.resolve();
    }

    expect(await screen.findByText('서버 점검 중입니다.')).toBeVisible();
    expect(login).toHaveBeenCalledOnce();
    expect(button).toBeEnabled();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
