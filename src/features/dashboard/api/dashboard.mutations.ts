'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authKeys } from '../../auth/api/auth.keys';
import type { User } from '../../auth/types/type';
import type { Enrollment } from '../types/type';
import { deleteEnrollment, updateUser } from './dashboard.api';
import { dashboardKeys } from './dashboard.keys';

export const useCancelEnrollmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: Pick<Enrollment, 'id' | 'userId'>) =>
      deleteEnrollment({ id }),
    onSuccess: (_, { userId }) =>
      queryClient.invalidateQueries({ queryKey: dashboardKeys.byUser(userId) }),
  });
};

export const useUpdateProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUser,
    onSuccess: ({ userId }, { id, name }) => {
      if (userId !== id) return;

      queryClient.setQueryData<User | null>(authKeys.me, (current) =>
        current?.id === userId ? { ...current, name } : undefined
      );
    },
  });
};
