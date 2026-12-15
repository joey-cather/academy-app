'use client';

import { useQuery } from '@tanstack/react-query';
import { queryPolicy } from '@/src/shared/api/queryPolicy';
import { getInstructors, getMajorInstructors } from './instructor.api';
import { instructorKeys } from './instructor.keys';

export const useInstructorsQuery = () =>
  useQuery({
    ...queryPolicy.catalog,
    queryKey: instructorKeys.list,
    queryFn: getInstructors,
  });

export const useMajorInstructorsQuery = () =>
  useQuery({
    ...queryPolicy.catalog,
    queryKey: instructorKeys.major,
    queryFn: getMajorInstructors,
  });
