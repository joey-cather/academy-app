import type { GetCoursesParams } from '../types/type';

const all = ['courses'] as const;
const detail = (courseId: string) => [...all, 'detail', courseId] as const;

export const courseKeys = {
  all,
  major: [...all, 'major'] as const,
  list: (params: Omit<GetCoursesParams, 'page'>) =>
    [...all, 'list', params] as const,
  detail,
  curriculum: (courseId: string) =>
    [...detail(courseId), 'curriculum'] as const,
  reviews: (courseId: string) => [...detail(courseId), 'reviews'] as const,
};
