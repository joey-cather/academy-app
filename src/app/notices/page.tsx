import Link from 'next/link';
import PushSubscriptionControl from '@/src/features/notices/PushSubscriptionControl';
import { readPushState } from '@/src/features/notices/store';

export const dynamic = 'force-dynamic';

export default function NoticesPage() {
  const { notices } = readPushState();

  return (
    <section className="mx-auto grid w-full max-w-2xl gap-5 px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">공지사항</h1>
        <Link
          href="/notices/admin"
          className="text-sm font-semibold text-blue-700 dark:text-blue-300"
        >
          테스트 공지 등록
        </Link>
      </div>
      <PushSubscriptionControl />
      {notices.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          아직 등록된 공지가 없어요.
        </p>
      )}
      {notices.map((notice) => (
        <article
          key={notice.id}
          id={`notice-${notice.id}`}
          className="scroll-mt-6 rounded-2xl border border-zinc-200 p-5 target:outline-2 target:outline-blue-500 dark:border-zinc-800"
        >
          <h2 className="break-words text-lg font-semibold">{notice.title}</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
            {notice.body}
          </p>
        </article>
      ))}
    </section>
  );
}
