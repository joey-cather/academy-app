import BadukGame from '@/src/features/baduk/components/BadukGame';
import { publicMetadata } from '@/src/shared/lib/publicMetadata';

export const metadata = publicMetadata({
  title: '바둑 | 아카데미 앱',
  description: '로그인 없이 친구 또는 초급 AI와 바둑 대국을 즐겨 보세요.',
  path: '/baduk',
});

export default function BadukPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold">바둑</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          로그인 없이 친구나 초급 AI와 대국하고 자동으로 점수를 확인하세요.
        </p>
        <BadukGame />
        <p className="mt-6 text-xs text-zinc-500 dark:text-zinc-400">
          바둑판 제공:{' '}
          <a
            href="https://github.com/jokkebk/jgoboard"
            className="underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            jgoboard · Joonas Pihlajamaa
          </a>{' '}
          (
          <a
            href="https://creativecommons.org/licenses/by-nc/4.0/"
            className="underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-NC 4.0
          </a>
          )
        </p>
      </div>
    </div>
  );
}
