import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { users } from '@/src/mocks/data/users';
import { server } from '@/src/mocks/server';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { renderWithProviders } from '@/src/test/renderWithProviders';
import type { ContactFormValues } from '../schemas/contact.schema';
import ContactPage from './ContactPage';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const inquiry: ContactFormValues = {
  name: '지우',
  email: 'guest@example.com',
  subject: '강의 문의',
  message: '문의 내용'.repeat(4),
};

async function renderContact() {
  const { container } = renderWithProviders(<ContactPage />);
  const button = await screen.findByRole('button', { name: '문의 제출' });

  const submit = (fields: Partial<ContactFormValues>) => {
    for (const [name, value] of Object.entries(fields)) {
      const field = container.querySelector(`[name="${name}"]`);
      if (!field) throw new Error(`${name} 입력란을 찾을 수 없습니다.`);
      fireEvent.change(field, { target: { value } });
    }
    fireEvent.click(button);
  };

  return { button, submit };
}

describe('문의 등록', () => {
  beforeEach(() => {
    router.replace.mockClear();
  });

  it('비회원은 이름과 이메일을 직접 입력하고 접수 알림을 확인한 뒤 홈으로 이동한다', async () => {
    const contact = vi.fn();
    server.use(
      http.post('/api/contact', async ({ request }) => {
        contact(await request.clone().json());
      })
    );
    const { submit } = await renderContact();
    expect(screen.getByRole('textbox', { name: '메시지' })).toBeVisible();
    submit(inquiry);
    expect(screen.getByDisplayValue(inquiry.name)).not.toHaveAttribute(
      'readonly'
    );
    expect(screen.getByDisplayValue(inquiry.email)).not.toHaveAttribute(
      'readonly'
    );

    expect(await screen.findByText('문의가 접수되었습니다.')).toBeVisible();
    expect(contact).toHaveBeenCalledExactlyOnceWith(inquiry);
    expect(router.replace).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(router.replace).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('회원은 이름과 이메일이 읽기 전용으로 채워지고 최대 길이의 제목과 메시지를 제출할 수 있다', async () => {
    const user = users[0];
    useAuthStore.getState().setAccessToken(`valid-access-token-${user.id}`);
    const { submit } = await renderContact();
    expect(await screen.findByDisplayValue(user.name)).toHaveAttribute(
      'readonly'
    );
    expect(screen.getByDisplayValue(user.email)).toHaveAttribute('readonly');

    submit({ subject: '가'.repeat(100), message: '나'.repeat(2000) });

    expect(await screen.findByText('문의가 접수되었습니다.')).toBeVisible();
  });

  it.each([
    { input: { name: '김' }, message: '이름은 최소 2자 이상이어야 합니다.' },
    {
      input: { email: 'user@example' },
      message: '메일 형식이 올바르지 않아요.',
    },
    {
      input: { subject: '가'.repeat(4) },
      message: '제목은 최소 5글자 이상이어야 합니다.',
    },
    {
      input: { subject: '가'.repeat(101) },
      message: '제목은 최대 100글자까지 가능합니다.',
    },
    {
      input: { message: '나'.repeat(19) },
      message: '메시지는 최소 20글자 이상이어야 합니다.',
    },
    {
      input: { message: '나'.repeat(2001) },
      message: '메시지는 최대 2000글자까지 가능합니다.',
    },
  ])(
    '문의 요청을 차단하고 검증 오류를 표시한다: $message',
    async ({ input, message }) => {
      const contact = vi.fn(() => HttpResponse.error());
      server.use(http.post('/api/contact', contact));
      const { submit } = await renderContact();

      submit({ ...inquiry, ...input });

      expect(await screen.findByText(message)).toBeVisible();
      expect(contact).not.toHaveBeenCalled();
    }
  );

  it('제출 중 중복 요청을 막고 실패한 문의를 다시 제출할 수 있다', async () => {
    const pending = Promise.withResolvers<void>();
    const contact = vi.fn(async () => {
      await pending.promise;
      return HttpResponse.json(
        { message: '접수에 실패했습니다.' },
        { status: 503 }
      );
    });
    server.use(http.post('/api/contact', contact, { once: true }));
    const { button, submit } = await renderContact();

    submit(inquiry);
    try {
      await waitFor(() => expect(contact).toHaveBeenCalledOnce());
      expect(button).toBeDisabled();
      fireEvent.click(button);
    } finally {
      pending.resolve();
    }

    expect(await screen.findByText('접수에 실패했습니다.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue(inquiry.message)).toBeVisible();
    expect(button).toBeEnabled();

    fireEvent.click(button);
    expect(await screen.findByText('문의가 접수되었습니다.')).toBeVisible();
  });

  it('사용자 조회에 실패하면 오류를 표시하고 문의 폼을 열지 않는다', async () => {
    useAuthStore.getState().setAccessToken('valid-access-token-1');
    server.use(
      http.get('/api/me', () =>
        HttpResponse.json({ message: '사용자 조회 실패' }, { status: 500 })
      )
    );
    renderWithProviders(<ContactPage />);

    expect(
      await screen.findByText('에러 발생: 사용자 조회 실패')
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '문의 제출' })
    ).not.toBeInTheDocument();
  });
});
