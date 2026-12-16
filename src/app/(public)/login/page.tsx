import LoginPage from '@/src/features/auth/components/LoginPage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '로그인 | 아카데미 앱',
  description: '아카데미 앱 계정으로 로그인하세요.',
  robots: { index: false, follow: false },
};

export default function Login() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <LoginPage />
    </div>
  );
}
