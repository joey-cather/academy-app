import type { Course, CourseFilters } from '@/src/features/course/types/type';
import type { PaginatedResponse } from '@/src/shared/types/type';
import { courses } from '@/src/mocks/data/courses';

const SITEMAP_PAGE_SIZE = 100;
const LIST_PAGE_SIZE = 20;
const MAX_PAGES = 500;

async function getCoursePage(
  page: number,
  pageSize: number,
  filters: CourseFilters = {}
): Promise<PaginatedResponse<Course> | null> {
  if (process.env.NEXT_PUBLIC_ENABLE_MSW === 'true') {
    const filtered = courses.filter(
      (course) =>
        (!filters.category || course.category === filters.category) &&
        (!filters.keyword ||
          course.title.toLowerCase().includes(filters.keyword.toLowerCase()))
    );

    return {
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    };
  }

  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiBaseUrl) return null;

  try {
    const url = new URL('/api/courses', apiBaseUrl);
    url.searchParams.set('page', String(page));
    url.searchParams.set('pageSize', String(pageSize));
    if (filters.category) url.searchParams.set('category', filters.category);
    if (filters.keyword) url.searchParams.set('keyword', filters.keyword);

    const response = await fetch(url, { next: { revalidate: 300 } });
    if (
      !response.ok ||
      !response.headers.get('content-type')?.includes('application/json')
    ) {
      return null;
    }

    const payload = (await response.json()) as {
      data?: PaginatedResponse<Course>;
    };
    const data = payload.data;
    if (
      !Array.isArray(data?.items) ||
      !Number.isInteger(data.totalPages) ||
      data.totalPages < 1
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function getFirstCoursePageForSeo(filters: CourseFilters = {}) {
  return getCoursePage(1, LIST_PAGE_SIZE, filters);
}

export async function getCoursesForSeo(
  maxPages = MAX_PAGES
): Promise<Course[]> {
  if (process.env.NEXT_PUBLIC_ENABLE_MSW === 'true') return courses;

  const result: Course[] = [];
  let totalPages = 1;

  for (
    let page = 1;
    page <= Math.min(totalPages, maxPages, MAX_PAGES);
    page++
  ) {
    const data = await getCoursePage(page, SITEMAP_PAGE_SIZE);
    if (!data) return [];
    result.push(...data.items);
    totalPages = data.totalPages;
  }

  return result;
}
