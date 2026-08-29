import type { NextAuthConfig } from 'next-auth';

/**
 * Edge-safe Auth.js config used by middleware.
 * Keep this free of Node-only providers (Credentials authorize hits the API route, not Edge).
 */
export const authConfig = {
  trustHost: true,
  secret:
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'abutwins-enterprise-secret-key-2026-production',
  pages: {
    signIn: '/auth/login',
    error: '/auth/login',
  },
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      if (
        pathname.startsWith('/auth/') ||
        pathname.startsWith('/api/health') ||
        pathname.startsWith('/api/auth') ||
        pathname.startsWith('/api/imei') ||
        pathname.startsWith('/api/inventory') ||
        pathname.startsWith('/api/sales') ||
        pathname.startsWith('/api/reports')
      ) {
        return true;
      }
      return !!auth;
    },
  },
} satisfies NextAuthConfig;
