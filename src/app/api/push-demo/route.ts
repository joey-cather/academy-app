import { randomUUID, timingSafeEqual } from 'node:crypto';
import { sendNotification } from 'web-push';
import { z } from 'zod';
import { updatePushState } from '@/src/features/notices/store';

export const runtime = 'nodejs';

const applicationServerKey = () => process.env.VAPID_PUBLIC_KEY;
const endpoint = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    const url = URL.parse(value);
    if (
      !url ||
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port
    )
      return false;

    return (
      [
        'fcm.googleapis.com',
        'updates.push.services.mozilla.com',
        'web.push.apple.com',
      ].includes(url.hostname) ||
      url.hostname.endsWith('.push.apple.com') ||
      url.hostname.endsWith('.notify.windows.com')
    );
  });
const subscription = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  }),
});
const action = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('subscribe'), subscription }),
  z.object({ kind: z.literal('unsubscribe'), subscription }),
  z.object({
    kind: z.literal('publish'),
    title: z.string().trim().min(1).max(70),
    body: z.string().trim().min(1).max(450),
  }),
]);

function fail(message: string, status: number) {
  return Response.json({ message }, { status });
}

export function GET() {
  const key = applicationServerKey();
  return key
    ? Response.json({ publicKey: key })
    : fail('서버의 Web Push 설정을 먼저 완료해 주세요.', 503);
}

export async function POST(request: Request) {
  try {
    return await handlePushRequest(request);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      return fail(
        '배포 서버에 공지와 구독을 저장할 수 없어요. 쓰기 가능한 저장소를 연결해 주세요.',
        503
      );
    }
    throw error;
  }
}

async function handlePushRequest(request: Request) {
  const publicKey = applicationServerKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  const token = process.env.PUSH_DEMO_ADMIN_TOKEN;
  if (!publicKey || !privateKey || !subject || !token) {
    return fail('서버의 Web Push 설정을 먼저 완료해 주세요.', 503);
  }

  const parsed = action.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('입력값을 확인해 주세요.', 400);

  const input = parsed.data;
  if (input.kind !== 'publish') {
    const incoming = input.subscription;
    let full = false;
    updatePushState((state) => {
      const index = state.subscriptions.findIndex(
        (row) => row.endpoint === incoming.endpoint
      );
      if (input.kind === 'unsubscribe') {
        if (
          index >= 0 &&
          state.subscriptions[index].keys.auth === incoming.keys.auth
        ) {
          state.subscriptions.splice(index, 1);
        }
      } else if (index >= 0) {
        state.subscriptions[index] = incoming;
      } else if (state.subscriptions.length < 30) {
        state.subscriptions.push(incoming);
      } else {
        full = true;
      }
    });
    return full
      ? fail('테스트 구독 한도에 도달했어요.', 409)
      : Response.json({ ok: true });
  }

  const supplied = Buffer.from(request.headers.get('x-push-demo-token') ?? '');
  const expected = Buffer.from(token);
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return fail('관리자 테스트 키가 올바르지 않아요.', 403);
  }

  const notice = { id: randomUUID(), title: input.title, body: input.body };
  const { subscriptions } = updatePushState((state) => {
    state.notices = [notice, ...state.notices].slice(0, 30);
  });
  const payload = JSON.stringify({
    ...notice,
    path: `/notices#notice-${notice.id}`,
  });
  const results = await Promise.allSettled(
    subscriptions.map(async (device) =>
      sendNotification(device, payload, {
        vapidDetails: { publicKey, privateKey, subject },
        timeout: 8000,
        TTL: 3600,
      })
    )
  );

  const expired = new Set(
    results.flatMap((result, index) =>
      result.status === 'rejected' &&
      [404, 410].includes(result.reason?.statusCode)
        ? [subscriptions[index].endpoint]
        : []
    )
  );
  if (expired.size) {
    updatePushState((state) => {
      state.subscriptions = state.subscriptions.filter(
        (row) => !expired.has(row.endpoint)
      );
    });
  }

  const accepted = results.filter(
    (result) => result.status === 'fulfilled'
  ).length;
  return Response.json(
    { accepted, failed: results.length - accepted },
    { status: 201 }
  );
}
