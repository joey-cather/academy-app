import type { Course } from '@/src/features/course/types/type';
import type { PaginatedResponse } from '@/src/shared/types/type';
import { courses } from '@/src/mocks/data/courses';

const PAGE_SIZE = 100;
const MAX_PAGES = 500;

export async function getCoursesForSeo(
  maxPages = MAX_PAGES
): Promise<Course[]> {
  if (process.env.NEXT_PUBLIC_ENABLE_MSW === 'true') return courses;

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiBaseUrl) return [];

  const result: Course[] = [];
  let totalPages = 1;

  try {
    for (
      let page = 1;
      page <= Math.min(totalPages, maxPages, MAX_PAGES);
      page++
    ) {
      const url = new URL('/api/courses', apiBaseUrl);
      url.searchParams.set('page', String(page));
      url.searchParams.set('pageSize', String(PAGE_SIZE));

      const response = await fetch(url, { next: { revalidate: 300 } });
      if (
        !response.ok ||
        !response.headers.get('content-type')?.includes('application/json')
      ) {
        return [];
      }

      const payload = (await response.json()) as {
        data?: PaginatedResponse<Course>;
      };
      if (
        !Array.isArray(payload.data?.items) ||
        !Number.isInteger(payload.data.totalPages) ||
        payload.data.totalPages < 1
      ) {
        return [];
      }

      result.push(...payload.data.items);
      totalPages = payload.data.totalPages;
    }
  } catch {
    return [];
  }

  return result;
}
