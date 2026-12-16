import { afterEach, expect, it, vi } from 'vitest';
import { generateMetadata } from './page';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('목업 모드에서는 서버 네트워크 요청 없이 강좌 메타데이터를 만든다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  const metadata = await generateMetadata({
    params: Promise.resolve({ id: '1' }),
  });

  expect(metadata.title).toBe('JavaScript 기초 | 아카데미 앱');
  expect(metadata.robots).toEqual({ index: true, follow: true });
  expect(fetch).not.toHaveBeenCalled();
});

it('API가 HTML을 반환해도 강좌 페이지 메타데이터 생성이 실패하지 않는다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'false');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response('<!DOCTYPE html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      })
    )
  );

  const metadata = await generateMetadata({
    params: Promise.resolve({ id: '1' }),
  });

  expect(metadata.robots).toEqual({ index: false, follow: false });
});
