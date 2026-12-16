import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { useSearchStore } from './src/features/dashboard/hooks/useSearchStore';
import { enrollments } from './src/mocks/data/enrollments';
import { server } from './src/mocks/server';
import { queryClient } from './src/shared/api/queryClient';
import { useAuthStore } from './src/shared/hooks/useAuthStore';

const initialEnrollments = structuredClone(enrollments);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });

  // 앱의 폼과 Provider가 같은 QueryClient를 사용하므로 테스트에서도 공유한다.
  const defaults = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({
    ...defaults,
    queries: { ...defaults.queries, retry: false },
  });
});

beforeEach(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  server.resetHandlers();
  // 수강 신청과 취소 핸들러가 직접 변경하는 배열을 원래 상태로 복구한다.
  enrollments.splice(
    0,
    enrollments.length,
    ...structuredClone(initialEnrollments)
  );
  queryClient.clear();
  useAuthStore.setState(useAuthStore.getInitialState(), true);
  useSearchStore.setState(useSearchStore.getInitialState(), true);
  window.localStorage.clear();
  window.sessionStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterAll(() => server.close());
