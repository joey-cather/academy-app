import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import PushSubscriptionControl from './PushSubscriptionControl';

test('shows a local test notification without calling the push API', async () => {
  const serviceWorker = Object.getOwnPropertyDescriptor(
    navigator,
    'serviceWorker'
  );
  const requestPermission = vi.fn().mockResolvedValue('granted');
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
  } finally {
    fetch.mockRestore();
    vi.unstubAllGlobals();
    if (serviceWorker)
      Object.defineProperty(navigator, 'serviceWorker', serviceWorker);
    else Reflect.deleteProperty(navigator, 'serviceWorker');
  }
});
