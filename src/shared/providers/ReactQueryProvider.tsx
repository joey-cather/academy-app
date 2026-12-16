'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { authKeys } from '@/src/features/auth/api/auth.keys';
import { dashboardKeys } from '@/src/features/dashboard/api/dashboard.keys';
import { queryClient } from '../api/queryClient';
import { useAuthStore } from '../hooks/useAuthStore';

export default function ReactQueryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(
    () =>
      useAuthStore.subscribe((current, previous) => {
        if (previous.accessToken && !current.accessToken) {
          queryClient.setQueryData(authKeys.me, null);
          void queryClient
            .cancelQueries({ queryKey: dashboardKeys.all })
            .then(() => {
              if (!useAuthStore.getState().accessToken) {
                queryClient.removeQueries({ queryKey: dashboardKeys.all });
              }
            });
        }
      }),
    []
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
