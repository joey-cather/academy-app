import type { Metadata } from 'next';
import GalleryRoom from '@/src/features/gallery/GalleryRoom';
import styles from '@/src/features/gallery/GalleryRoom.module.css';

export const metadata: Metadata = {
  title: '미술관 | 아카데미 앱',
};

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  const exitHref =
    typeof from === 'string' &&
    /^\/(?![\/\\])[^\\\s]*$/.test(from) &&
    from !== '/gallery'
      ? from
      : '/';

  return (
    <section
      className={`${styles.page} mx-auto grid w-full max-w-5xl gap-5 px-4 py-8 sm:gap-7 sm:px-6 sm:py-12`}
    >
      <header className={`${styles.pageIntro} grid gap-2`}>
        <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
          미술관
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          다섯 작가의 전시실
        </h1>
        <p className="max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          방향키 또는 WASD로 복도를 걷고, 작가 이름이 붙은 문으로 들어가 작품을
          둘러보세요.
        </p>
      </header>
      <GalleryRoom exitHref={exitHref} />
    </section>
  );
}
