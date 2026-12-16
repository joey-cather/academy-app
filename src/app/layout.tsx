import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import AppLayout from '../shared/layouts/AppLayout';
import ReactQueryProvider from '../shared/providers/ReactQueryProvider';
import { NotificationProvider } from '../shared/providers/NotificationProvider';

const geistSans = localFont({
  src: './fonts/geist-latin.woff2',
  variable: '--font-geist-sans',
  weight: '100 900',
});

const geistMono = localFont({
  src: './fonts/geist-mono-latin.woff2',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'https://academy-app-deploy.vercel.app'
  ),
  title: '아카데미 앱 | 온라인 학습 플랫폼',
  description:
    '온라인으로 강의를 수강하고, 학습 진도를 관리할 수 있는 아카데미 플랫폼입니다.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: '아카데미 앱 | 온라인 학습 플랫폼',
    description:
      '온라인으로 강의를 수강하고, 학습 진도를 관리할 수 있는 아카데미 플랫폼입니다.',
    url: '/',
    siteName: 'Academy App',
    locale: 'ko_KR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko-KR">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100`}
      >
        <ReactQueryProvider>
          <NotificationProvider>
            <AppLayout>{children}</AppLayout>
          </NotificationProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
