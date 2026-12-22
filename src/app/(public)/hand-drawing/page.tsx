import type { Metadata } from 'next';
import HandDrawing from '@/src/features/hand-drawing/HandDrawing';

export const metadata: Metadata = { title: '손으로 그리기 | 학원 관리 시스템' };

export default function HandDrawingPage() {
  return (
    <section className="mx-auto grid w-full max-w-2xl gap-5 px-4 py-8 sm:py-12">
      <div className="grid gap-2">
        <h1 className="text-3xl font-bold tracking-tight">손으로 그리기</h1>
        <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          엄지와 검지를 붙이고 움직여 선을 그려보세요. 손가락을 떼면 그리기를
          멈춰요.
        </p>
      </div>
      <HandDrawing />
    </section>
  );
}
