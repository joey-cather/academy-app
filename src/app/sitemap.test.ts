import { afterEach, expect, it, vi } from 'vitest';
import { courses } from '@/src/mocks/data/courses';
import sitemap from './sitemap';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('목업 강좌와 공개 페이지만 사이트맵에 포함한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  const entries = await sitemap();
  const urls = entries.map((entry) => entry.url);

  expect(urls).toContain('https://academy-app-deploy.vercel.app');
  expect(urls).toContain('https://academy-app-deploy.vercel.app/courses');
  expect(urls).toContain('https://academy-app-deploy.vercel.app/instructors');
  expect(urls).toContain('https://academy-app-deploy.vercel.app/baduk');
  expect(urls).toContain('https://academy-app-deploy.vercel.app/sudoku');
  expect(urls).toContain('https://academy-app-deploy.vercel.app/contact');
  expect(urls).toContain(
    `https://academy-app-deploy.vercel.app/courses/${courses[0].id}`
  );
  expect(urls).toHaveLength(courses.length + 6);
  expect(urls.some((url) => url.includes('/dashboard'))).toBe(false);
  expect(urls.some((url) => url.includes('/login'))).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});

it('실제 API 강좌 목록을 끝 페이지까지 조회한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'false');
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ data: { items: [courses[0]], totalPages: 2 } })
    )
    .mockResolvedValueOnce(
      Response.json({ data: { items: [courses[1]], totalPages: 2 } })
    );
  vi.stubGlobal('fetch', fetch);

  const entries = await sitemap();

  expect(fetch).toHaveBeenCalledTimes(2);
  expect(entries.map((entry) => entry.url)).toContain(
    'https://academy-app-deploy.vercel.app/courses/2'
  );
  expect(entries).toHaveLength(8);
});

it('API가 HTML을 반환하면 존재가 확인되지 않은 강좌를 제외한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'false');
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response('<!DOCTYPE html>', {
        headers: { 'Content-Type': 'text/html' },
      })
    )
  );

  const entries = await sitemap();

  expect(entries).toHaveLength(6);
});
