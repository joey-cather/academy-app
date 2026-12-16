'use client';

import Image from 'next/image';
import { useInstructorsQuery } from '../api/instructor.queries';
import { useEffect } from 'react';
import StatusMessage from '@/src/shared/components/StatusMessage';

export default function InstructorsPage() {
  const { data: instructors, isLoading, isError } = useInstructorsQuery();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (isLoading)
    return <StatusMessage kind="loading">로딩 중...</StatusMessage>;
  if (isError)
    return (
      <StatusMessage kind="error">
        강사 정보를 불러올 수 없습니다.
      </StatusMessage>
    );
  if (!instructors?.length)
    return <StatusMessage kind="empty">등록된 강사가 없습니다.</StatusMessage>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {instructors?.map((instructor) => (
        <div
          key={instructor.id}
          className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800 hover:shadow-md transition"
        >
          {instructor.profileImage && (
            <div className="relative h-40 rounded-lg mb-4 overflow-hidden">
              <Image
                src={instructor.profileImage}
                alt={instructor.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
                unoptimized={true} // SVG 안전하게 렌더링
              />
            </div>
          )}
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-2">
            {instructor.name}
          </h2>
          <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-2">
            {instructor.bio}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {instructor.specialties.map((s) => (
              <span
                key={s}
                className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 px-2 py-1 rounded"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
