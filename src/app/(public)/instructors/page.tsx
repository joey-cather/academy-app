import InstructorsPage from '@/src/features/instructor/components/InstructorsPage';

export default function Instructors() {
  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">
          강사 목록
        </h1>
        <InstructorsPage />
      </div>
    </div>
  );
}
