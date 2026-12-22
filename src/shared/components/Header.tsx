'use client';
import Link from 'next/link';
import { useSession } from '@/src/features/auth/hooks/useSession';
import { useLogoutMutation } from '@/src/features/auth/api/auth.mutations';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useNotification } from '../providers/NotificationProvider';

type Theme = 'light' | 'dark';
const themeChangeEvent = 'academy-theme-change';

function getTheme(): Theme {
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function subscribeTheme(onChange: () => void) {
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  window.addEventListener('storage', onChange);
  window.addEventListener(themeChangeEvent, onChange);
  preference.addEventListener('change', onChange);

  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(themeChangeEvent, onChange);
    preference.removeEventListener('change', onChange);
  };
}

const Header = () => {
  const { status } = useSession();
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');

  const { mutateAsync: logout } = useLogoutMutation();

  const router = useRouter();

  const { notify } = useNotification();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    window.dispatchEvent(new Event(themeChangeEvent));
  }, [theme]);

  const handleClickDashboard = useCallback(() => {
    if (status === 'anonymous') {
      notify({
        type: 'alert',
        message: '먼저 로그인해 주세요.',
        onConfirm: () => {
          router.push('/login');
        },
      });
    } else {
      router.push('/dashboard');
    }
  }, [status, notify, router]);

  const handleClickLogout = useCallback(async () => {
    try {
      const response = await logout();
      if (response.success) {
        router.replace('/');
      }
    } catch (error) {
      if (error instanceof Error) {
        notify({
          type: 'alert',
          message: error.message,
        });
      }
    }
  }, [logout, notify, router]);

  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3 lg:min-h-16 lg:flex-row lg:items-center lg:justify-between lg:py-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white ring-1 ring-zinc-300 dark:ring-zinc-700">
              A
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-700 dark:text-zinc-200">
            <Link
              href="/courses"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              강좌보기
            </Link>
            <Link
              href="/instructors"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              강사보기
            </Link>
            <Link
              href="/baduk"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              바둑
            </Link>
            <Link
              href="/sudoku"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              스도쿠
            </Link>
            <Link
              href="/notices"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              공지사항
            </Link>
            <Link
              href="/hand-drawing"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              손으로 그리기
            </Link>
            <button
              onClick={handleClickDashboard}
              className="hover:text-zinc-900 hover:scale-105 cursor-pointer dark:hover:text-white"
            >
              대시보드
            </button>
            <Link
              href="/contact"
              className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
            >
              문의하기
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3 self-end lg:self-auto">
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="rounded-full border border-zinc-300 p-2 text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m4.93 19.07 1.41-1.41" />
                <path d="m17.66 6.34 1.41-1.41" />
              </svg>
            )}
            <span className="sr-only">
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </span>
          </button>
          {status === 'authenticated' ? (
            <button
              onClick={handleClickLogout}
              className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              로그아웃
            </button>
          ) : status === 'anonymous' ? (
            <Link
              href="/login"
              className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-800 shadow-sm hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              로그인
            </Link>
          ) : (
            <span
              role="status"
              className="text-sm text-zinc-600 dark:text-zinc-300"
            >
              {status === 'loading'
                ? '로그인 확인 중...'
                : '로그인 상태 확인 실패'}
            </span>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
