import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'picsum.photos', pathname: '/seed/**' },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        pathname: '/7.x/initials/svg',
      },
    ],
  },
};

export default nextConfig;
