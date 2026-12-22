import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Header from './Header';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockNotify = vi.fn();
const mockLogout = vi.fn();
const session = vi.hoisted(() => ({
  status: 'anonymous' as 'loading' | 'error' | 'anonymous' | 'authenticated',
}));

// Header가 기대하는 Next.js 컴포넌트/훅 의존성을 테스트용으로 고정한다.
vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

vi.mock('@/src/features/auth/hooks/useSession', () => ({
  useSession: () => ({ status: session.status, user: null }),
}));

vi.mock('@/src/features/auth/api/auth.mutations', () => ({
  useLogoutMutation: () => ({
    mutateAsync: mockLogout,
  }),
}));

vi.mock('../providers/NotificationProvider', () => ({
  useNotification: () => ({
    notify: mockNotify,
  }),
}));

// 시스템 테마 감지 결과를 테스트 케이스별로 바꿔 끼우기 위한 헬퍼다.
const createMatchMediaImplementation =
  (matches: boolean) => (query: string) => ({
    matches: query === '(prefers-color-scheme: dark)' ? matches : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });

// 렌더링과 토글 버튼 조회를 짧게 유지해 각 테스트가 의도만 드러내도록 한다.
const renderHeader = () => render(<Header />);

const getThemeToggle = (theme: 'light' | 'dark') =>
  screen.getByRole('button', {
    name: theme === 'dark' ? /switch to light mode/i : /switch to dark mode/i,
  });

describe('Header dark mode toggle', () => {
  beforeEach(() => {
    // 각 테스트가 이전 테마 상태에 영향받지 않도록 브라우저 상태를 초기화한다.
    localStorage.clear();
    document.documentElement.dataset.theme = 'light';
    mockPush.mockReset();
    mockReplace.mockReset();
    mockNotify.mockReset();
    mockLogout.mockReset();
    session.status = 'anonymous';

    vi.mocked(window.matchMedia).mockImplementation(
      createMatchMediaImplementation(false)
    );
  });

  it('renders the toggle button in light mode by default', () => {
    renderHeader();
    const toggleButton = getThemeToggle('light');

    expect(toggleButton).toBeInTheDocument();
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('toggles between dark and light mode when clicked', () => {
    renderHeader();
    const darkModeButton = getThemeToggle('light');

    // 첫 클릭으로 dark mode로 전환된다.
    fireEvent.click(darkModeButton);

    const lightModeButton = getThemeToggle('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(lightModeButton).toHaveAttribute('aria-pressed', 'true');

    // 다시 클릭하면 light mode로 복귀한다.
    fireEvent.click(lightModeButton);

    expect(getThemeToggle('light')).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('initializes dark mode from localStorage', () => {
    localStorage.setItem('theme', 'dark');

    renderHeader();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getThemeToggle('dark')).toHaveAttribute('aria-pressed', 'true');
  });

  it('저장된 다크 테마로 새로고침해도 하이드레이션 오류가 없다', async () => {
    localStorage.setItem('theme', 'dark');
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Header />);
    document.body.append(container);
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    let root: Root | undefined;

    try {
      await act(async () => {
        root = hydrateRoot(container, <Header />);
      });
      expect(consoleError).not.toHaveBeenCalled();
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(getThemeToggle('dark')).toHaveAttribute('aria-pressed', 'true');
    } finally {
      await act(async () => root?.unmount());
      container.remove();
      consoleError.mockRestore();
    }
  });

  it('falls back to the system dark preference when no stored theme exists', () => {
    // 저장된 테마가 없을 때는 OS 선호도 값을 초기 테마로 사용한다.
    vi.mocked(window.matchMedia).mockImplementation(
      createMatchMediaImplementation(true)
    );

    renderHeader();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getThemeToggle('dark')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Header 인증 상태', () => {
  beforeEach(() => {
    session.status = 'anonymous';
    mockPush.mockReset();
    mockReplace.mockReset();
    mockNotify.mockReset();
    mockLogout.mockReset();
  });

  it('로그인 확인 중에는 로그인과 로그아웃을 표시하지 않는다', () => {
    session.status = 'loading';
    renderHeader();

    expect(screen.getByRole('status')).toHaveTextContent('로그인 확인 중...');
    expect(screen.queryByRole('link', { name: '로그인' })).toBeNull();
    expect(screen.queryByRole('button', { name: '로그아웃' })).toBeNull();
  });

  it('비로그인 사용자는 안내를 확인한 뒤 로그인 화면으로 이동한다', () => {
    renderHeader();
    fireEvent.click(screen.getByRole('button', { name: '대시보드' }));

    expect(mockNotify).toHaveBeenCalledWith(
      expect.objectContaining({ message: '먼저 로그인해 주세요.' })
    );
    expect(mockPush).not.toHaveBeenCalled();
    mockNotify.mock.calls[0][0].onConfirm();
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('인증된 사용자는 대시보드와 로그아웃을 사용할 수 있다', async () => {
    session.status = 'authenticated';
    mockLogout.mockResolvedValue({ success: true });
    renderHeader();

    fireEvent.click(screen.getByRole('button', { name: '대시보드' }));
    expect(mockPush).toHaveBeenCalledWith('/dashboard');
    fireEvent.click(screen.getByRole('button', { name: '로그아웃' }));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });

  it('사용자 조회 오류를 로그인 상태로 표시하지 않는다', () => {
    session.status = 'error';
    renderHeader();

    expect(screen.getByRole('status')).toHaveTextContent(
      '로그인 상태 확인 실패'
    );
    expect(screen.queryByRole('button', { name: '로그아웃' })).toBeNull();
  });
});

it('groups additional links and closes the disclosure on Escape or outside press', () => {
  renderHeader();
  const trigger = screen.getByText('더보기');
  const menu = trigger.closest('details');
  expect(menu).not.toHaveAttribute('open');

  fireEvent.click(trigger);
  expect(menu).toHaveAttribute('open');
  expect(screen.getByRole('link', { name: '바둑' })).toHaveAttribute(
    'href',
    '/baduk'
  );
  expect(screen.getByRole('link', { name: '스도쿠' })).toHaveAttribute(
    'href',
    '/sudoku'
  );
  expect(screen.getByRole('link', { name: '공지사항' })).toHaveAttribute(
    'href',
    '/notices'
  );
  expect(screen.getByRole('link', { name: '손으로 그리기' })).toHaveAttribute(
    'href',
    '/hand-drawing'
  );

  fireEvent.keyDown(screen.getByRole('link', { name: '바둑' }), {
    key: 'Escape',
  });
  expect(menu).not.toHaveAttribute('open');
  expect(trigger).toHaveFocus();

  fireEvent.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(menu).not.toHaveAttribute('open');
});
