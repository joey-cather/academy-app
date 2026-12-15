import { QueryClient } from '@tanstack/react-query';
import { queryPolicy } from './queryPolicy';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: queryPolicy.defaults,
      mutations: { retry: false },
    },
  });
}

export const queryClient = createQueryClient();
