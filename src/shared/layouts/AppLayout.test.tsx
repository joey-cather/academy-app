import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { beforeEach, expect, test, vi } from 'vitest';
import AppLayout from './AppLayout';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('../components/Header', () => ({
  default: () => <header>Navigation</header>,
}));

beforeEach(() => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  return () => scroll.mockRestore();
});

function openHome() {
  vi.mocked(usePathname).mockReturnValue('/');
  return render(
    <AppLayout>
      <h1>Existing home</h1>
    </AppLayout>
  );
}

async function enterPin(pin: string) {
  await waitFor(() => expect(screen.getByLabelText('6자리 PIN')).toBeEnabled());
  fireEvent.change(screen.getByLabelText('6자리 PIN'), {
    target: { value: pin },
  });
}

async function enterPattern(points: number[]) {
  fireEvent.click(screen.getByRole('button', { name: '점 연결' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: '점 1' })).toBeEnabled()
  );
  for (const point of points) {
    fireEvent.click(screen.getByRole('button', { name: `점 ${point}` }));
  }
  fireEvent.click(screen.getByRole('button', { name: '확인' }));
}

test('opens the existing home after a valid PIN', async () => {
  openHome();
  expect(
    screen.getByRole('heading', { name: '학원 관리 시스템' })
  ).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Existing home' })).toBeNull();
  expect(screen.queryByRole('banner')).toBeNull();

  await enterPin('12345');
  expect(screen.getByLabelText('6자리 PIN')).toBeEnabled();
  expect(screen.getByLabelText('6자리 PIN')).toHaveValue('12345');

  await enterPin('123456');

  expect(
    await screen.findByRole('heading', { name: 'Existing home' })
  ).toBeVisible();
  expect(screen.getByRole('banner')).toBeVisible();
  await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  expect(window.scrollTo).toHaveBeenCalledWith({
    top: 0,
    left: 0,
    behavior: 'instant',
  });
});

test('opens the existing home after a valid pattern', async () => {
  openHome();
  await enterPattern([1, 2, 5, 8]);
  expect(
    await screen.findByRole('heading', { name: 'Existing home' })
  ).toBeVisible();
});

test('uses separate view transitions for the unlock method and the home screen', async () => {
  const root = document.documentElement;
  const transitionKinds: (string | undefined)[] = [];
  const original = Object.getOwnPropertyDescriptor(
    document,
    'startViewTransition'
  );
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value: (update: ViewTransitionUpdateCallback) => {
      transitionKinds.push(root.dataset.academyTransition);
      const updateDone = Promise.resolve().then(update);
      return { ready: updateDone, finished: updateDone };
    },
  });

  try {
    openHome();
    fireEvent.click(screen.getByRole('button', { name: '점 연결' }));
    expect(
      await screen.findByRole('group', { name: '패턴 점 9개' })
    ).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'PIN' }));
    await enterPin('123456');
    expect(
      await screen.findByRole('heading', { name: 'Existing home' })
    ).toBeVisible();
    expect(transitionKinds).toEqual([
      'unlock-method',
      'unlock-method',
      'unlock-home',
    ]);
    await waitFor(() =>
      expect(root).not.toHaveAttribute('data-academy-transition')
    );
  } finally {
    if (original)
      Object.defineProperty(document, 'startViewTransition', original);
    else Reflect.deleteProperty(document, 'startViewTransition');
    delete root.dataset.academyTransition;
  }
});

test('shares five failed attempts, keeps the lock after remount, and expires after ten minutes', async () => {
  const time = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
  try {
    const { unmount } = openHome();
    for (let attempt = 1; attempt <= 4; attempt++) {
      await enterPin('000000');
      expect(
        await screen.findByText(new RegExp(`${attempt}/5회 실패`))
      ).toBeVisible();
    }

    await enterPattern([1, 2, 3, 6]);
    expect(
      await screen.findByText('5회 실패하여 10분 동안 잠겼어요.')
    ).toBeVisible();
    expect(screen.getByRole('button', { name: '점 1' })).toBeDisabled();
    unmount();

    const next = openHome();
    await screen.findByText('5회 실패하여 10분 동안 잠겼어요.');
    expect(screen.getByLabelText('6자리 PIN')).toBeDisabled();
    next.unmount();

    time.mockReturnValue(1_600_000);
    openHome();
    await waitFor(() =>
      expect(screen.getByLabelText('6자리 PIN')).toBeEnabled()
    );
    await enterPin('000000');
    expect(await screen.findByText(/1\/5회 실패/)).toBeVisible();
  } finally {
    time.mockRestore();
  }
});

test('keeps direct links accessible without an introduction', () => {
  vi.mocked(usePathname).mockReturnValue('/courses');
  render(
    <AppLayout>
      <h1>Courses</h1>
    </AppLayout>
  );

  expect(screen.getByRole('heading', { name: 'Courses' })).toBeVisible();
  expect(screen.queryByLabelText('6자리 PIN')).toBeNull();
});
