'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/src/shared/hooks/useAuthStore';
import { createUser, loginUser, logoutUser } from './auth.api';
import { authKeys } from './auth.keys';

function useUpdateSession() {
  const queryClient = useQueryClient();

  return async (accessToken: string | null) => {
    // 인증 상태가 바뀌기 전에 시작한 사용자 조회 결과가 캐시에 남지 않도록 한다.
    await queryClient.cancelQueries({ queryKey: authKeys.me });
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
