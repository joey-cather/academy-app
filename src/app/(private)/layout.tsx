'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/src/features/auth/hooks/useSession';
import { useNotification } from '@/src/shared/providers/NotificationProvider';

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
    return <p className="text-center mt-8">로딩 중...</p>;
  if (status === 'error')
    return <p className="text-center mt-8 text-red-600">오류 발생</p>;
  if (status === 'anonymous') return <p>로그인이 필요합니다.</p>;

  return children;
}
