import { fireEvent, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { queryClient } from '@/src/shared/api/queryClient';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import UserInformation from './UserInformation';

const user = users[2];
const updateUrl = '/api/dashboard/update/user';
const changes = { name: '지우', password: 'abc123', confirmPassword: 'abc123' };

async function renderProfile() {
  useAuthStore.getState().setAccessToken(`valid-access-token-${user.id}`);
  const { container } = renderWithProviders(<UserInformation />);
  const email = await screen.findByDisplayValue(user.email);
  const name = screen.getByDisplayValue(user.name);
  const password = container.querySelector('input[name="password"]');
  const confirmPassword = container.querySelector(
    'input[name="confirmPassword"]'
  );
  if (!password || !confirmPassword)
    throw new Error('비밀번호 입력란을 찾을 수 없습니다.');
  const button = screen.getByRole('button', { name: '수정' });

  const submit = (values = changes) => {
    fireEvent.change(name, { target: { value: values.name } });
    fireEvent.change(password, { target: { value: values.password } });
    fireEvent.change(confirmPassword, {
      target: { value: values.confirmPassword },
    });
    fireEvent.click(button);
  };

  return { name, email, password, confirmPassword, button, submit };
}

describe('프로필 수정', () => {
  it('이름은 수정할 수 있고 이메일은 읽기 전용이며 비밀번호 두 칸은 비어 있다', async () => {
    const { name, email, password, confirmPassword } = await renderProfile();

    expect(name).not.toHaveAttribute('readonly');
    expect(email).toHaveAttribute('readonly');
    expect(password).toHaveValue('');
    expect(confirmPassword).toHaveValue('');
  });

  it.each([
    { input: { name: '김' }, message: '이름은 최소 2글자 이상이어야 합니다.' },
    {
      input: { password: '12345', confirmPassword: '12345' },
      message: '비밀번호는 최소 6자 이상이어야 합니다.',
    },
    {
      input: { confirmPassword: 'abc124' },
      message: '비밀번호가 일치하지 않습니다.',
    },
  ])(
    '수정 요청을 차단하고 검증 오류를 표시한다: $message',
    async ({ input, message }) => {
      const update = vi.fn(() => HttpResponse.error());
      server.use(http.post(updateUrl, update));
      const { submit } = await renderProfile();

      submit({ ...changes, ...input });

      expect(await screen.findByText(message)).toBeVisible();
      expect(update).not.toHaveBeenCalled();
    }
  );

  it('조회한 사용자 ID로 수정하고 성공 알림을 확인하면 비밀번호만 초기화한다', async () => {
    const update = vi.fn();
    // 요청만 기록하고 응답은 기존 MSW 핸들러에 맡긴다.
    server.use(
      http.post(updateUrl, async ({ request }) => {
        update(await request.clone().json());
      })
    );
    const { name, email, password, confirmPassword, submit } =
      await renderProfile();
    submit();

    expect(
      await screen.findByText('회원 정보가 수정되었습니다.')
    ).toBeVisible();
    expect(update).toHaveBeenCalledExactlyOnceWith({
      id: user.id,
      email: user.email,
      name: changes.name,
      password: changes.password,
    });
    expect(queryClient.getQueryData(authKeys.me)).toEqual({
      ...user,
      name: changes.name,
    });
    expect(password).toHaveValue(changes.password);
    expect(confirmPassword).toHaveValue(changes.confirmPassword);

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(password).toHaveValue('');
    expect(confirmPassword).toHaveValue('');
    expect(name).toHaveValue(changes.name);
    expect(email).toHaveValue(user.email);
  });

  it('수정 실패 시 입력값을 유지해 다시 제출할 수 있다', async () => {
    server.use(
      http.post(
        updateUrl,
        () =>
          HttpResponse.json(
            { message: '수정에 실패했습니다.' },
            { status: 503 }
          ),
        { once: true }
      )
    );
    const { button, name, submit } = await renderProfile();
    submit();

    expect(await screen.findByText('수정에 실패했습니다.')).toBeVisible();
    expect(queryClient.getQueryData(authKeys.me)).toEqual(user);
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(name).toHaveValue(changes.name);
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(
      await screen.findByText('회원 정보가 수정되었습니다.')
    ).toBeVisible();
  });
});
