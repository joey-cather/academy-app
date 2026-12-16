'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { dashboardKeys } from '../../dashboard/api/dashboard.keys';
import { createUser, loginUser, logoutUser } from './auth.api';
import { authKeys } from './auth.keys';

function useUpdateSession() {
  const queryClient = useQueryClient();

  return async (accessToken: string | null) => {
    // 이전 세션에서 시작한 조회와 대시보드 캐시를 새 세션에 남기지 않는다.
    await Promise.all([
      queryClient.cancelQueries({ queryKey: authKeys.me }),
      queryClient.cancelQueries({ queryKey: dashboardKeys.all }),
    ]);
    queryClient.removeQueries({ queryKey: dashboardKeys.all });
    useAuthStore.getState().setAccessToken(accessToken);
    void queryClient.invalidateQueries({ queryKey: authKeys.me });
  };
}

export const useLoginMutation = () => {
  const updateSession = useUpdateSession();

  return useMutation({
    mutationFn: loginUser,
    onSuccess: ({ accessToken }) => updateSession(accessToken),
  });
};

export const useLogoutMutation = () => {
  const updateSession = useUpdateSession();

  return useMutation({
    mutationFn: logoutUser,
    onSuccess: ({ success }) => {
      if (success) return updateSession(null);
    },
  });
};

export const useRegisterMutation = () =>
  useMutation({ mutationFn: createUser });
