import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  updatePushState,
  type Notice,
  type Subscription,
} from '@/src/features/notices/store';
import { POST } from './route';

const { state, send } = vi.hoisted(() => ({
  state: { notices: [] as Notice[], subscriptions: [] as Subscription[] },
  send: vi.fn(),
}));

vi.mock('web-push', () => ({ sendNotification: send }));
vi.mock('@/src/features/notices/store', () => ({
  updatePushState: vi.fn((update: (value: typeof state) => void) => {
    update(state);
    return state;
  }),
}));

beforeEach(() => {
  vi.stubEnv('VAPID_PUBLIC_KEY', 'test-public-key');
  vi.stubEnv('VAPID_PRIVATE_KEY', 'test-private-key');
  vi.stubEnv('VAPID_SUBJECT', 'mailto:test@example.com');
  vi.stubEnv('PUSH_DEMO_ADMIN_TOKEN', 'test-admin');
  state.notices = [];
  state.subscriptions = [];
  send.mockReset();
});

afterEach(() => vi.unstubAllEnvs());

function call(payload: unknown, token = 'test-admin') {
  return POST(
    new Request('http://localhost/api/push-demo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-push-demo-token': token,
      },
      body: JSON.stringify(payload),
    })
  );
}

test('registers three devices and sends one notice to each', async () => {
  for (let index = 0; index < 3; index++) {
    const response = await call({
      kind: 'subscribe',
      subscription: {
        endpoint: `https://fcm.googleapis.com/fcm/send/${index}`,
        keys: { p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) },
      },
    });
    expect(response.status).toBe(200);
  }

  send
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce({ statusCode: 410 })
    .mockResolvedValueOnce(undefined);
  const response = await call({
    kind: 'publish',
    title: '테스트 공지',
    body: '수신 확인',
  });

  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ accepted: 2, failed: 1 });
  expect(state.notices).toHaveLength(1);
  expect(state.subscriptions).toHaveLength(2);
  expect(send).toHaveBeenCalledTimes(3);
  expect(JSON.parse(send.mock.calls[0][1]).path).toBe(
    `/notices#notice-${state.notices[0].id}`
  );
});

test('rejects publication without the administrator test key', async () => {
  const response = await call(
    { kind: 'publish', title: '공지', body: '본문' },
    'incorrect'
  );
  expect(response.status).toBe(403);
  expect(state.notices).toHaveLength(0);
  expect(send).not.toHaveBeenCalled();
});

test('returns a storage error when the deployed filesystem is read-only', async () => {
  vi.mocked(updatePushState).mockImplementationOnce(() => {
    throw Object.assign(new Error('Read-only filesystem'), { code: 'EROFS' });
  });
  const response = await call({ kind: 'publish', title: '공지', body: '본문' });
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({
    message: expect.stringContaining('저장소'),
  });
  expect(send).not.toHaveBeenCalled();
});
