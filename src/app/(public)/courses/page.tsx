import { Suspense } from 'react';
import CoursesPage from '@/src/features/course/components/CoursesPage';
import StatusMessage from '@/src/shared/components/StatusMessage';
import { publicMetadata } from '@/src/shared/lib/publicMetadata';
import { getFirstCoursePageForSeo } from '@/src/shared/lib/getCoursesForSeo';
import { serializeJsonLd, siteUrl } from '@/src/shared/lib/seo';
import { isCourseCategory } from '@/src/features/course/types/type';

export const metadata = publicMetadata({
  title: '강좌 목록 | 아카데미 앱',
  description: '아카데미 앱의 온라인 강좌를 분야별로 찾고 살펴보세요.',
  path: '/courses',
});

export const revalidate = 300;

export default async function Courses({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string | string[];
    keyword?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const filters = {
    category:
      typeof params.category === 'string' && isCourseCategory(params.category)
        ? params.category
        : undefined,
    keyword:
      typeof params.keyword === 'string'
        ? params.keyword || undefined
        : undefined,
  };
  const initialPage = await getFirstCoursePageForSeo(filters);
  const courses = initialPage?.items ?? [];
  const courseListJsonLd =
    !filters.category && !filters.keyword && courses.length >= 3
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: courses.slice(0, 20).map((course, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${siteUrl}/courses/${course.id}`,
            item: {
              '@type': 'Course',
              url: `${siteUrl}/courses/${course.id}`,
              name: course.title,
              description: course.description,
              provider: {
                '@type': 'Organization',
                name: 'Academy App',
                url: siteUrl,
              },
            },
          })),
        }
      : null;

  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      {courseListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(courseListJsonLd),
          }}
        />
      )}
      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
          강좌 목록
        </h1>
        <Suspense
          fallback={<StatusMessage kind="loading">로딩 중...</StatusMessage>}
        >
          <CoursesPage initialPage={initialPage} initialFilters={filters} />
        </Suspense>
      </div>
    </div>
  );
}
