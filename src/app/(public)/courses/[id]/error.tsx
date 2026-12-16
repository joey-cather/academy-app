'use client';

import Link from 'next/link';

export default function CourseDetailError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 text-center">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
        강좌 페이지를 불러올 수 없습니다.
      </h1>
      <div className="mt-6 flex justify-center gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-zinc-900 px-4 py-2 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          다시 시도
        </button>
        <Link href="/courses" className="rounded-md border px-4 py-2">
          강좌 목록
        </Link>
      </div>
    </div>
  );
}
