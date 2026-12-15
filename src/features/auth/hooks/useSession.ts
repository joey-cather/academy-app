'use client';

import { useMeQuery } from '../api/auth.queries';

export function useSession() {
  const query = useMeQuery();

  if (query.isPending) return { status: 'loading', user: null } as const;
  if (query.isError) return { status: 'error', user: null } as const;
  if (!query.data) return { status: 'anonymous', user: null } as const;
  return { status: 'authenticated', user: query.data } as const;
}
