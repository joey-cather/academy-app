'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/src/features/auth/hooks/useSession';
import { useNotification } from '@/src/shared/providers/NotificationProvider';
import StatusMessage from '@/src/shared/components/StatusMessage';

export default function PrivateLayout({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  const { notify } = useNotification();

  useEffect(() => {
    if (status === 'anonymous') {
      notify({
        type: 'alert',
        message: '먼저 로그인해 주세요.',
        onConfirm: () => router.push('/login'),
      });
    }
  }, [status, notify, router]);

  if (status === 'loading')
    return <StatusMessage kind="loading">로딩 중...</StatusMessage>;
  if (status === 'error')
    return <StatusMessage kind="error">오류 발생</StatusMessage>;
  if (status === 'anonymous') return <p>로그인이 필요합니다.</p>;

  return children;
}
