import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PushSubscriptionControl from './PushSubscriptionControl';

test('shows a local notification and sets badge 1 without calling the push API', async () => {
  const serviceWorker = Object.getOwnPropertyDescriptor(
    navigator,
    'serviceWorker'
  );
  const requestPermission = vi.fn().mockResolvedValue('granted');
  const badge = Object.getOwnPropertyDescriptor(navigator, 'setAppBadge');
  const setAppBadge = vi.fn().mockResolvedValue(undefined);
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const register = vi.fn().mockResolvedValue({
    active: { state: 'activated' },
    showNotification,
  });
  const fetch = vi.spyOn(window, 'fetch');
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('Notification', { requestPermission });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register },
  });
  Object.defineProperty(navigator, 'setAppBadge', {
    configurable: true,
    value: setAppBadge,
  });

  try {
    render(<PushSubscriptionControl />);
    fireEvent.click(
      screen.getByRole('button', { name: '이 기기에서 알림 테스트' })
    );

    expect(await screen.findByText('테스트 알림을 표시했어요.')).toBeVisible();
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(register).toHaveBeenCalledWith('/push-worker/sw.js', {
      scope: '/push-worker/',
    });
    expect(showNotification).toHaveBeenCalledWith(
      '테스트 공지',
      expect.objectContaining({
        data: { path: '/notices' },
      })
    );
    expect(fetch).not.toHaveBeenCalled();
    expect(setAppBadge).toHaveBeenCalledWith(1);
  } finally {
    fetch.mockRestore();
    vi.unstubAllGlobals();
    if (serviceWorker)
      Object.defineProperty(navigator, 'serviceWorker', serviceWorker);
    else Reflect.deleteProperty(navigator, 'serviceWorker');
    if (badge) Object.defineProperty(navigator, 'setAppBadge', badge);
    else Reflect.deleteProperty(navigator, 'setAppBadge');
  }
});

test('clears the badge when opening notices or returning to the visible page', () => {
  const badge = Object.getOwnPropertyDescriptor(navigator, 'clearAppBadge');
  const clearAppBadge = vi.fn().mockResolvedValue(undefined);
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('visible');
  Object.defineProperty(navigator, 'clearAppBadge', {
    configurable: true,
    value: clearAppBadge,
  });

  try {
    render(<PushSubscriptionControl />);
    expect(clearAppBadge).toHaveBeenCalledOnce();

    visibility.mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(clearAppBadge).toHaveBeenCalledOnce();

    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    expect(clearAppBadge).toHaveBeenCalledTimes(2);
  } finally {
    visibility.mockRestore();
    if (badge) Object.defineProperty(navigator, 'clearAppBadge', badge);
    else Reflect.deleteProperty(navigator, 'clearAppBadge');
  }
});
