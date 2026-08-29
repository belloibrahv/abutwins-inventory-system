import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@abutwins/types', '@abutwins/validation', '@abutwins/database'],
  // Inlined at build so Edge middleware always trusts Railway/proxy hosts
  env: {
    AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST || 'true',
  },
};

export default nextConfig;
