'use client';

import { useEffect, useState } from 'react';

const api = '/api/push-demo';
const scope = '/push-worker/';
const worker = `${scope}sw.js`;

async function request(options?: RequestInit) {
  const response = await fetch(api, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(
      data?.message ??
        `알림 서버 응답을 확인해 주세요 (HTTP ${response.status}).`
    );
  }
  return data;
}

async function activeWorker() {
  const registration = await navigator.serviceWorker.register(worker, {
    scope,
  });
  if (registration.active?.state === 'activated') return registration;

  const candidate =
    registration.installing ?? registration.waiting ?? registration.active;
  if (!candidate) throw new Error('알림 워커를 준비할 수 없어요.');

  await new Promise<void>((resolve, reject) => {
    function check() {
      if (candidate?.state === 'activated') {
        cleanup();
        resolve();
      } else if (candidate?.state === 'redundant') {
        cleanup();
        reject(new Error('알림 워커를 시작하지 못했어요.'));
      }
    }
    function cleanup() {
      window.clearTimeout(timer);
      candidate?.removeEventListener('statechange', check);
    }
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('알림 워커 준비 시간이 초과됐어요.'));
    }, 8000);
    candidate.addEventListener('statechange', check);
    check();
  });
  return registration;
}

async function ownRegistration() {
  const registration = await navigator.serviceWorker.getRegistration(worker);
  return registration?.scope === new URL(scope, window.location.origin).href
    ? registration
    : undefined;
}

export default function PushSubscriptionControl() {
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function clearBadge() {
      if (document.visibilityState === 'visible') {
        void navigator.clearAppBadge?.().catch(() => {});
      }
    }

    clearBadge();
    document.addEventListener('visibilitychange', clearBadge);
    return () => document.removeEventListener('visibilitychange', clearBadge);
  }, []);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    let active = true;
    void ownRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then((item) => {
        if (active) setSubscribed(Boolean(item));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function testNotification() {
    if (
      !window.isSecureContext ||
      !('serviceWorker' in navigator) ||
      !('Notification' in window)
    ) {
      setMessage('Mac의 Chrome에서 localhost 주소로 열어 주세요.');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setMessage('브라우저 설정에서 알림 권한을 허용해 주세요.');
        return;
      }
      const registration = await activeWorker();
      await registration.showNotification('테스트 공지', {
        body: '이 기기에서 알림이 어떻게 보이는지 확인해 보세요.',
        icon: '/push-icon-192.png',
        data: { path: '/notices' },
      });
      await navigator.setAppBadge?.(1).catch(() => {});
      setMessage('테스트 알림을 표시했어요.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : '테스트 알림을 표시하지 못했어요.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function changeSubscription(enable: boolean) {
    if (
      !window.isSecureContext ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      setMessage(
        'HTTPS와 Web Push를 지원하는 브라우저가 필요해요. iPhone에서는 홈 화면에서 웹 앱을 열어 주세요.'
      );
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      let item: PushSubscription | null | undefined;
      if (enable) {
        if ((await Notification.requestPermission()) !== 'granted') {
          setMessage('브라우저 설정에서 알림 권한을 허용해 주세요.');
          return;
        }
        const { publicKey } = await request();
        if (
          typeof publicKey !== 'string' ||
          !/^[A-Za-z0-9_-]{87}$/.test(publicKey)
        ) {
          throw new Error('서버의 VAPID 공개 키 형식을 확인해 주세요.');
        }
        const key = Uint8Array.from(
          atob(publicKey.replace(/-/g, '+').replace(/_/g, '/')),
          (char) => char.charCodeAt(0)
        );
        const registration = await activeWorker();
        item =
          (await registration.pushManager.getSubscription()) ??
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: key,
          }));
      } else {
        const registration = await ownRegistration();
        item = await registration?.pushManager.getSubscription();
      }

      if (item) {
        await request({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: enable ? 'subscribe' : 'unsubscribe',
            subscription: item.toJSON(),
          }),
        });
        if (!enable) await item.unsubscribe();
      }
      setSubscribed(enable);
      setMessage(
        enable
          ? '이 기기의 알림 구독을 등록했어요.'
          : '이 기기의 알림을 껐어요.'
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '알림 설정에 실패했어요.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold">이 기기의 알림</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        iPhone에서는 사이트를 홈 화면에 추가하고 아이콘으로 열어 주세요.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={testNotification}
          disabled={busy}
          className="min-h-11 rounded-lg border border-zinc-400 px-4 text-sm font-semibold disabled:opacity-50"
        >
          이 기기에서 알림 테스트
        </button>
        <button
          type="button"
          onClick={() => changeSubscription(true)}
          disabled={busy}
          className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {subscribed ? '구독 다시 등록' : '알림 켜기'}
        </button>
        {subscribed && (
          <button
            type="button"
            onClick={() => changeSubscription(false)}
            disabled={busy}
            className="min-h-11 rounded-lg border border-zinc-400 px-4 text-sm font-semibold disabled:opacity-50"
          >
            알림 끄기
          </button>
        )}
      </div>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
