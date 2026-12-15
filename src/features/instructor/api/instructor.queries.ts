'use client';

import { useQuery } from '@tanstack/react-query';
import { getInstructors, getMajorInstructors } from './instructor.api';
import { instructorKeys } from './instructor.keys';

export const useInstructorsQuery = () =>
  useQuery({
    queryKey: instructorKeys.list,
    queryFn: getInstructors,
  });

export const useMajorInstructorsQuery = () =>
  useQuery({
    queryKey: instructorKeys.major,
    queryFn: getMajorInstructors,
  });
