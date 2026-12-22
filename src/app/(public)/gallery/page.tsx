import type { Metadata } from 'next';
import GalleryRoom from '@/src/features/gallery/GalleryRoom';
import styles from '@/src/features/gallery/GalleryRoom.module.css';
import { exhibitionArtist } from '@/src/features/gallery/exhibition';

export const metadata: Metadata = {
  title: `${exhibitionArtist}의 물의 풍경 | 미술관`,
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
          물의 풍경
        </h1>
        <p className="max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          {exhibitionArtist}가 그린 세 점의 물가 풍경을 둘러보고 감상을
          나눠보세요.
        </p>
      </header>
      <GalleryRoom exitHref={exitHref} />
    </section>
  );
}
