import type { Metadata } from 'next';
import Link from 'next/link';
import SkyView from '@/src/features/sky-observer/SkyView';
import { observationFromQuery } from '@/src/features/sky-observer/observer';

export const metadata: Metadata = { title: '밤하늘 보기 | 학원 관리 시스템' };

export default async function ObservePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const observation = observationFromQuery(await searchParams);

  return (
    <section className="mx-auto grid w-full max-w-4xl gap-5 px-4 py-8 sm:py-12">
      <Link
        href="/sky-observer"
        className="text-sm font-semibold text-blue-700 dark:text-blue-300"
      >
        ← 관측 장소 선택
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">밤하늘 보기</h1>
      {observation ? (
        <SkyView initial={observation} />
      ) : (
        <p>지구본에서 관측 장소와 시각을 먼저 선택해 주세요.</p>
      )}
    </section>
  );
}
