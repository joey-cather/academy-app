import type { Metadata } from 'next';

export function publicMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: 'Academy App',
      locale: 'ko_KR',
      type: 'website',
    },
  };
}
