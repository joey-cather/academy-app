'use client';

import { useQuery } from '@tanstack/react-query';
import { getMe } from './auth.api';
import { authKeys } from './auth.keys';

export const useMeQuery = () =>
  useQuery({
    queryKey: authKeys.me,
    queryFn: getMe,
  });
