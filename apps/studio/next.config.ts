import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  env: { VERCEL_ENV: process.env.VERCEL_ENV ?? '' },
  transpilePackages: ['@maruplanner/design-tokens'],
};

export default nextConfig;
