'use client';

import Link from 'next/link';
import { TextField } from '@/src/shared/components/FormField';
import useLoginForm from '../hooks/useLoginForm';

const LoginPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useLoginForm();

  return (
    <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <h1 className="mb-6 text-center text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        로그인
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="메일"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <TextField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          로그인
        </button>

        <div className="text-center text-sm text-zinc-600 dark:text-zinc-300">
          <Link
            href="/register"
            className="font-medium text-zinc-900 underline dark:text-zinc-50"
          >
            가입하기
          </Link>
        </div>
      </form>
    </div>
  );
};

export default LoginPage;
