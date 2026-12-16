import { QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createQueryClient } from '@/src/shared/api/queryClient';
import Home from './page';

it('데이터 요청 전에도 홈 소개를 서버 HTML에 포함한다', () => {
  const html = renderToStaticMarkup(
    <QueryClientProvider client={createQueryClient()}>
      <Home />
    </QueryClientProvider>
  );

  expect(html).toContain('학원 운영을 더 쉽고 간편하게');
  expect(html).toContain('강좌 목록');
  expect(html).toContain('로딩 중...');
});
