import { QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { createQueryClient } from '@/src/shared/api/queryClient';
import Courses from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  window.history.replaceState({}, '', '/');
});

it('강좌 목록의 첫 이미지를 서버 HTML에 포함한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  const page = await Courses({ searchParams: Promise.resolve({}) });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={createQueryClient()}>
      {page}
    </QueryClientProvider>
  );

  expect(html).toContain('JavaScript 기초');
  expect(html).toContain('alt="JavaScript 기초"');
  expect(html).toContain('fetchPriority="high"');
});

it('필터 URL에서는 해당 강좌만 서버 HTML에 포함한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  window.history.replaceState({}, '', '/courses?category=english');
  const page = await Courses({
    searchParams: Promise.resolve({ category: 'english' }),
  });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={createQueryClient()}>
      {page}
    </QueryClientProvider>
  );

  expect(html).toContain('alt="기초 영어 회화"');
  expect(html).not.toContain('alt="JavaScript 기초"');
});
