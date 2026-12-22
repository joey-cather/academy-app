import type { Metadata } from 'next';
import GlobePicker from '@/src/features/sky-observer/GlobePicker';

export const metadata: Metadata = { title: '별자리 관측 | 학원 관리 시스템' };

export default function SkyObserverPage() {
  return (
    <section className="mx-auto grid w-full max-w-4xl gap-5 px-4 py-8 sm:py-12">
      <div className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">별자리 관측</h1>
        <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          지구본에서 관측할 장소를 고르고, 그곳의 밤하늘에서 별자리와 행성을
          찾아보세요.
        </p>
      </div>
      <GlobePicker />
    </section>
  );
}
