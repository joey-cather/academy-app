import { http, HttpResponse } from 'msw';
import type {
  UnlockAttempt,
  UnlockStatus,
} from '@/src/features/home/api/introUnlock';

const STORAGE_KEY = 'academy-intro-demo-lock';
const FAILURE_LIMIT = 5;
const LOCK_DURATION = 10 * 60_000;
const DEMO_CODES = { pin: '123456', pattern: '1258' };
const EMPTY: UnlockStatus = { failures: 0, until: 0 };
let fallback = EMPTY;

function readStatus(now: number): UnlockStatus {
  let stored = fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    stored =
      Number.isInteger(data?.failures) && Number.isFinite(data?.until)
        ? data
        : EMPTY;
  } catch {
    // Storage may be unavailable in some browser contexts.
  }
  return stored.until && stored.until <= now ? EMPTY : stored;
}

function saveStatus(status: UnlockStatus) {
  fallback = status;
  try {
    if (status === EMPTY) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(status));
  } catch {
    // Keep the mock usable for the current page even if storage is unavailable.
  }
}

export const introUnlockHandlers = [
  http.get('/api/intro-unlock', () =>
    HttpResponse.json({ data: readStatus(Date.now()) })
  ),
  http.post<never, UnlockAttempt>('/api/intro-unlock', async ({ request }) => {
    const payload = await request.json().catch(() => null);
    const method = payload?.method;
    const value = payload?.value;
    const valid =
      typeof value === 'string' &&
      ((method === 'pin' && /^[0-9]{6}$/.test(value)) ||
        (method === 'pattern' &&
          /^[1-9]{4,9}$/.test(value) &&
          new Set(value).size === value.length));

    if (!valid) {
      return HttpResponse.json(
        { message: '입력 형식을 확인해 주세요.' },
        { status: 400 }
      );
    }

    const now = Date.now();
    const previous = readStatus(now);
    if (previous.until > now) {
      return HttpResponse.json({ data: { ...previous, unlocked: false } });
    }

    const unlocked = value === DEMO_CODES[method];
    const failures = previous.failures + 1;
    const status = unlocked
      ? EMPTY
      : {
          failures,
          until: failures >= FAILURE_LIMIT ? now + LOCK_DURATION : 0,
        };
    saveStatus(status);
    return HttpResponse.json({ data: { ...status, unlocked } });
  }),
];
