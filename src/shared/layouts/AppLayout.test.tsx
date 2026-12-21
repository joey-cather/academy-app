import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { expect, test, vi } from 'vitest';
import AppLayout from './AppLayout';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('../components/Header', () => ({
  default: () => <header>Navigation</header>,
}));

test('opens the existing home after the visitor enters', async () => {
  vi.mocked(usePathname).mockReturnValue('/');
  render(
    <AppLayout>
      <h1>Existing home</h1>
    </AppLayout>
  );

  expect(
    screen.getByRole('heading', { name: '학원 관리 시스템' })
  ).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Existing home' })).toBeNull();
  expect(screen.queryByRole('banner')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: '메인으로 이동' }));

  expect(screen.getByRole('heading', { name: 'Existing home' })).toBeVisible();
  expect(screen.getByRole('banner')).toBeVisible();
  expect(screen.queryByRole('button', { name: '메인으로 이동' })).toBeNull();
  await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
});

test('keeps direct links accessible without an introduction', () => {
  vi.mocked(usePathname).mockReturnValue('/courses');
  render(
    <AppLayout>
      <h1>Courses</h1>
    </AppLayout>
  );

  expect(screen.getByRole('heading', { name: 'Courses' })).toBeVisible();
  expect(screen.queryByRole('button', { name: '메인으로 이동' })).toBeNull();
});
