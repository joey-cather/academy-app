'use client';

import Link from 'next/link';
import { TextField } from '@/src/shared/components/FormField';
import PrimaryButton from '@/src/shared/components/PrimaryButton';
import useRegisterForm from '../hooks/useRegisterForm';

const RegisterPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useRegisterForm();

  return (
    <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <h1 className="mb-6 text-center text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        회원가입
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="이름"
          type="text"
          error={errors.name?.message}
          {...register('name')}
        />

        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <TextField
          label="비밀번호"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <TextField
          label="비밀번호 확인"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <PrimaryButton
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full"
        >
          회원가입
        </PrimaryButton>

        <div className="text-center text-sm text-zinc-600 dark:text-zinc-300">
          <Link
            href="/login"
            className="font-medium text-zinc-900 underline dark:text-zinc-50"
          >
            로그인
          </Link>
        </div>
      </form>
    </div>
  );
};

export default RegisterPage;
