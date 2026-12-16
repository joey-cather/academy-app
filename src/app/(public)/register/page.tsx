import RegisterPage from '@/src/features/auth/components/RegisterPage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '회원가입 | 아카데미 앱',
  description: '아카데미 앱 계정을 만드세요.',
  robots: { index: false, follow: false },
};

export default function Register() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <RegisterPage />
    </div>
  );
}
