'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { createQueryClient, queryClient } from '../api/queryClient';
import { useAuthStore } from '../hooks/useAuthStore';

export default function ReactQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [client] = useState(() =>
    typeof window === 'undefined' ? createQueryClient() : queryClient
  );

  useEffect(
    () =>
      useAuthStore.subscribe((current, previous) => {
        if (previous.accessToken && !current.accessToken) {
          client.setQueryData(authKeys.me, null);
          void client
            .cancelQueries({ queryKey: dashboardKeys.all })
            .then(() => {
              if (!useAuthStore.getState().accessToken) {
                client.removeQueries({ queryKey: dashboardKeys.all });
              }
            });
        }
      }),
    [client]
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
