import SudokuGame from '@/src/features/sudoku/components/SudokuGame';
import { createPuzzle } from '@/src/features/sudoku/lib/puzzle';
import { publicMetadata } from '@/src/shared/lib/publicMetadata';

export const metadata = publicMetadata({
  title: '스도쿠 | 아카데미 앱',
  description: '로그인 없이 스도쿠 퍼즐을 풀어 보세요.',
  path: '/sudoku',
});

export default function SudokuPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold">스도쿠</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          로그인 없이 숫자 퍼즐을 풀어 보세요.
        </p>
        <SudokuGame initialPuzzle={createPuzzle()} />
      </div>
    </div>
  );
}
