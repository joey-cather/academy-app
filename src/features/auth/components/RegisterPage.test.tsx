import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import type { RegisterFormValues } from '../schemas/register.schema';
import RegisterPage from './RegisterPage';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const validForm: RegisterFormValues = {
  name: '지우',
  email: 'new-student@example.com',
  password: 'abc123',
  confirmPassword: 'abc123',
};
const successMessage = '회원가입을 축하합니다! 로그인 화면으로 이동합니다.';

function renderRegister() {
  const { container } = renderWithProviders(<RegisterPage />);
  const button = screen.getByRole('button', { name: '회원가입' });

  const submit = (fields: Partial<RegisterFormValues>) => {
    for (const [name, value] of Object.entries(fields)) {
      const input = container.querySelector(`input[name="${name}"]`);
      if (!input) throw new Error(`${name} 입력란을 찾을 수 없습니다.`);
      fireEvent.change(input, { target: { value } });
    }
    fireEvent.click(button);
  };

  return { button, submit };
}

describe('회원가입', () => {
  beforeEach(() => {
    router.replace.mockClear();
  });

  it('빈 폼을 제출하면 이름, 이메일, 비밀번호 오류를 함께 표시한다', async () => {
    const { button } = renderRegister();
    fireEvent.click(button);

    expect(
      await screen.findByText('이름은 최소 2자 이상이어야 합니다.')
    ).toBeVisible();
    expect(screen.getByText('메일 형식이 올바르지 않아요.')).toBeVisible();
    expect(
      screen.getByText('비밀번호는 최소 6자 이상이어야 합니다.')
    ).toBeVisible();
  });

  it.each([
    {
      field: '이름 길이',
      input: { name: '김' },
      message: '이름은 최소 2자 이상이어야 합니다.',
    },
    {
      field: '이메일 형식',
      input: { email: 'user@example' },
      message: '메일 형식이 올바르지 않아요.',
    },
    {
      field: '비밀번호 길이',
      input: { password: '12345', confirmPassword: '12345' },
      message: '비밀번호는 최소 6자 이상이어야 합니다.',
    },
    {
      field: '비밀번호 일치 여부',
      input: { confirmPassword: 'abc124' },
      message: '비밀번호가 일치하지 않습니다.',
    },
  ])(
    '$field 검증에 실패하면 가입 요청을 보내지 않는다',
    async ({ input, message }) => {
      const register = vi.fn(() => HttpResponse.error());
      server.use(http.post('/api/register', register));
      const { submit } = renderRegister();

      submit({ ...validForm, ...input });

      expect(await screen.findByText(message)).toBeVisible();
      expect(register).not.toHaveBeenCalled();
    }
  );

  it('가입 성공 알림을 확인한 뒤 로그인 화면으로 이동한다', async () => {
    const { submit } = renderRegister();
    submit(validForm);

    expect(await screen.findByText(successMessage)).toBeVisible();
    expect(router.replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/login');
  });

  it('중복 이메일 안내를 닫고 이메일만 수정해 다시 가입할 수 있다', async () => {
    const { submit } = renderRegister();
    submit({ ...validForm, email: users[0].email });

    expect(
      await screen.findByText('이미 존재하는 이메일입니다.')
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(router.replace).not.toHaveBeenCalled();

    submit({ email: validForm.email });
    expect(await screen.findByText(successMessage)).toBeVisible();
  });

  it('응답 대기 중 중복 제출을 막고 서버 오류가 나면 버튼을 다시 활성화한다', async () => {
    const pending = Promise.withResolvers<void>();
    const register = vi.fn();
    server.use(
      http.post('/api/register', async ({ request }) => {
        register(await request.json());
        await pending.promise;
        return HttpResponse.json(
          { message: '서버 점검 중입니다.' },
          { status: 503 }
        );
      })
    );
    const { button, submit } = renderRegister();

    submit(validForm);
    try {
      await waitFor(() => expect(register).toHaveBeenCalledOnce());
      expect(button).toBeDisabled();
      fireEvent.click(button);
    } finally {
      pending.resolve();
    }

    expect(await screen.findByText('서버 점검 중입니다.')).toBeVisible();
    const { name, email, password } = validForm;
    expect(register).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name, email, password })
    );
    expect(button).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});
