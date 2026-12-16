'use client';

import Link from 'next/link';
import useContactForm from '../hooks/useContactForm';
import { useMeQuery } from '@/src/features/auth/api/auth.queries';
import { useEffect } from 'react';
import { TextAreaField, TextField } from '@/src/shared/components/FormField';
import PrimaryButton from '@/src/shared/components/PrimaryButton';
import StatusMessage from '@/src/shared/components/StatusMessage';

const ContactPage = () => {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useContactForm();

  const { data: me, isLoading, isError, error } = useMeQuery();

  useEffect(() => {
    if (me) {
      setValue('name', me.name);
      setValue('email', me.email);
    }
  }, [me, setValue]);

  if (isLoading)
    return <StatusMessage kind="loading">로딩 중...</StatusMessage>;
  if (isError)
    return (
      <StatusMessage kind="error">에러 발생: {error?.message}</StatusMessage>
    );

  return (
    <div className="w-full max-w-lg rounded-xl bg-white p-8 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <h1 className="mb-6 text-center text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        문의하기
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="이름"
          type="text"
          readOnly={!!me}
          error={errors.name?.message}
          {...register('name')}
        />

        <TextField
          label="이메일"
          type="email"
          readOnly={!!me}
          error={errors.email?.message}
          {...register('email')}
        />

        <TextField
          label="제목"
          type="text"
          error={errors.subject?.message}
          {...register('subject')}
        />

        <TextAreaField
          label="메시지"
          rows={5}
          error={errors.message?.message}
          {...register('message')}
        />

        <PrimaryButton
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full"
        >
          문의 제출
        </PrimaryButton>

        <div className="text-center text-sm text-zinc-600 dark:text-zinc-300">
          <Link
            href="/"
            className="font-medium text-zinc-900 underline dark:text-zinc-50"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </form>
    </div>
  );
};

export default ContactPage;
