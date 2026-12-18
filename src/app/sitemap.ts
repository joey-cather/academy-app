import type { MetadataRoute } from 'next';
import { getCoursesForSeo } from '@/src/shared/lib/getCoursesForSeo';
import { siteUrl } from '@/src/shared/lib/seo';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCoursesForSeo();

  return [
    { url: siteUrl },
    { url: `${siteUrl}/courses` },
    { url: `${siteUrl}/instructors` },
    { url: `${siteUrl}/baduk` },
    { url: `${siteUrl}/sudoku` },
    { url: `${siteUrl}/contact` },
    ...courses.map((course) => ({
      url: `${siteUrl}/courses/${course.id}`,
      lastModified: course.updatedAt,
    })),
  ];
}
