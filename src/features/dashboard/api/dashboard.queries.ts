'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';
import { queryPolicy } from '@/src/shared/api/queryPolicy';
import type { DashboardEnrollment } from '../types/type';
import { getDashboardData } from './dashboard.api';
import { dashboardKeys } from './dashboard.keys';

const dashboardOptions = (userId?: number) =>
  queryOptions({
    ...queryPolicy.dashboard,
    queryKey: dashboardKeys.byUser(userId),
    queryFn: getDashboardData,
    enabled: !!userId,
  });

const newestFirst = (items: readonly DashboardEnrollment[]) =>
  [...items].sort(
    (a, b) => Date.parse(b.enrolledAt) - Date.parse(a.enrolledAt)
  );

export const useDashboardQuery = (userId?: number) =>
  useQuery(dashboardOptions(userId));

export const useSortedEnrollmentsQuery = (userId?: number) =>
  useQuery({
    ...dashboardOptions(userId),
    select: newestFirst,
  });
