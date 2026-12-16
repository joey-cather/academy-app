import { Suspense } from 'react';
import CoursesPage from '@/src/features/course/components/CoursesPage';
import StatusMessage from '@/src/shared/components/StatusMessage';
import { publicMetadata } from '@/src/shared/lib/publicMetadata';

export const metadata = publicMetadata({
  title: '강좌 목록 | 아카데미 앱',
  description: '아카데미 앱의 온라인 강좌를 분야별로 찾고 살펴보세요.',
  path: '/courses',
});

export default function Courses() {
  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
          강좌 목록
        </h1>
        <Suspense
          fallback={<StatusMessage kind="loading">로딩 중...</StatusMessage>}
        >
          <CoursesPage />
        </Suspense>
      </div>
    </div>
  );
}
