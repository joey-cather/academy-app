import { afterEach, expect, it, vi } from 'vitest';
import CourseDetail from './page';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '@/src/shared/api/queryClient';
import { NotificationProvider } from '@/src/shared/providers/NotificationProvider';

afterEach(() => vi.unstubAllEnvs());

it('강좌 상세 대표 이미지를 서버 HTML에 포함한다', async () => {
  vi.stubEnv('NEXT_PUBLIC_ENABLE_MSW', 'true');
  const page = await CourseDetail({ params: Promise.resolve({ id: '3' }) });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={createQueryClient()}>
      <NotificationProvider>{page}</NotificationProvider>
    </QueryClientProvider>
  );

  expect(html).toContain('alt="기초 영어 회화"');
  expect(html).toContain('fetchPriority="high"');
});
