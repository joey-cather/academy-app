import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '학원 관리 시스템',
    short_name: 'Academy',
    start_url: '/notices',
    scope: '/',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#208aef',
    icons: [
      { src: '/push-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/push-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
