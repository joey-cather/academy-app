'use client';

import { useMeQuery } from '../api/auth.queries';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';

export function useSession() {
  const query = useMeQuery();
  const accessToken = useAuthStore((state) => state.accessToken);

  if (query.isPending) return { status: 'loading', user: null } as const;
  if (query.isError) return { status: 'error', user: null } as const;
  if (!accessToken || !query.data)
    return { status: 'anonymous', user: null } as const;
  return { status: 'authenticated', user: query.data } as const;
}
