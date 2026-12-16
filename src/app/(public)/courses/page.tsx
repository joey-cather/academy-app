import { Suspense } from 'react';
import CoursesPage from '@/src/features/course/components/CoursesPage';

export default function Courses() {
  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
          강좌 목록
        </h1>
        <Suspense fallback={<p className="text-center mt-8">로딩 중...</p>}>
          <CoursesPage />
        </Suspense>
      </div>
    </div>
  );
}
