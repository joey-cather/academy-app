'use client';
import Link from 'next/link';
import { useSession } from '@/src/features/auth/hooks/useSession';
import { useLogoutMutation } from '@/src/features/auth/api/auth.mutations';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { captureAnalytics } from '../lib/captureAnalytics';
import { useNotification } from '../providers/NotificationProvider';

type Theme = 'light' | 'dark';
const themeChangeEvent = 'academy-theme-change';
const additionalLinks = [
  { href: '/baduk', label: '바둑' },
  { href: '/sudoku', label: '스도쿠' },
  { href: '/notices', label: '공지사항' },
  { href: '/hand-drawing', label: '손으로 그리기' },
  { href: '/map-lab', label: '경로 비교' },
  { href: '/sky-observer', label: '별자리 관측' },
  { href: '/gallery', label: '미술관' },
];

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
  const pathname = usePathname();

  const { notify } = useNotification();
  const additionalMenu = useRef<HTMLDetailsElement>(null);

  function closeAdditionalMenu() {
    if (additionalMenu.current) additionalMenu.current.open = false;
  }

  useEffect(() => {
    function handleOutsidePress(event: PointerEvent) {
      const menu = additionalMenu.current;
      if (
        menu?.open &&
        event.target instanceof Node &&
        !menu.contains(event.target)
      ) {
        menu.open = false;
      }
    }

    document.addEventListener('pointerdown', handleOutsidePress);
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePress);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    window.dispatchEvent(new Event(themeChangeEvent));
  }, [theme]);

  const trackMenu = useCallback(
    (menu: string) => {
      if (pathname === '/')
        void captureAnalytics({ name: 'menu_clicked', menu });
    },
    [pathname]
  );

  const handleClickDashboard = useCallback(() => {
    trackMenu('dashboard');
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
  }, [status, notify, router, trackMenu]);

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
    <header
      data-app-header
      className="relative z-10 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80"
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-2 lg:min-h-16 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-x-8 lg:py-0">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white ring-1 ring-zinc-300 dark:ring-zinc-700">
            A
          </span>
        </Link>
        <nav
          aria-label="주 메뉴"
          className="relative col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-700 dark:text-zinc-200 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:gap-x-4"
        >
          <Link
            href="/courses"
            onClick={() => trackMenu('courses')}
            className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
          >
            강좌보기
          </Link>
          <Link
            href="/instructors"
            onClick={() => trackMenu('instructors')}
            className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
          >
            강사보기
          </Link>
          <button
            onClick={handleClickDashboard}
            className="hover:text-zinc-900 hover:scale-105 cursor-pointer dark:hover:text-white"
          >
            대시보드
          </button>
          <Link
            href="/contact"
            onClick={() => trackMenu('contact')}
            className="hover:text-zinc-900 hover:scale-105 dark:hover:text-white"
          >
            문의하기
          </Link>
          <details
            ref={additionalMenu}
            className="group lg:relative"
            onKeyDown={(event) => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return;
              event.stopPropagation();
              const menu = event.currentTarget;
              menu.open = false;
              menu.querySelector('summary')?.focus();
            }}
          >
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-md pr-1 font-medium hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-white [&::-webkit-details-marker]:hidden">
              더보기
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </summary>
            <ul className="absolute inset-x-0 top-full z-10 mt-1 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 sm:right-auto sm:w-44">
              {additionalLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={
                      href === '/gallery' && pathname !== href
                        ? `/gallery?from=${encodeURIComponent(pathname)}`
                        : href
                    }
                    onClick={() => {
                      closeAdditionalMenu();
                      trackMenu(href.slice(1));
                    }}
                    className="flex min-h-11 items-center rounded-lg px-3 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </nav>
        <div className="col-start-2 row-start-1 flex items-center gap-2 justify-self-end lg:col-start-3 lg:gap-3">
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
