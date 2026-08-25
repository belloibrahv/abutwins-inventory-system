import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@abutwins/types', '@abutwins/validation', '@abutwins/database'],
};

export default nextConfig;
