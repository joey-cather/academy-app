'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dashboardKeys } from '../../dashboard/api/dashboard.keys';
import { createEnrollment } from './course.api';

export const useCreateEnrollmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createEnrollment,
    onSuccess: (_, { userId }) => {
      void queryClient.invalidateQueries({
        queryKey: dashboardKeys.byUser(userId),
      });
    },
  });
};
