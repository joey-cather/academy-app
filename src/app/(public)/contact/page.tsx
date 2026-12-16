import ContactPage from '@/src/features/inquiry/components/ContactPage';
import { publicMetadata } from '@/src/shared/lib/publicMetadata';

export const metadata = publicMetadata({
  title: '문의하기 | 아카데미 앱',
  description: '아카데미 앱 강좌와 이용에 관한 문의를 남겨 주세요.',
  path: '/contact',
});

export default function Contact() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <ContactPage />
    </div>
  );
}
