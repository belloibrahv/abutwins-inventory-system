import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';

/**
 * Railway (and other platforms) probe with Host: healthcheck.railway.app.
 * Auth.js throws UntrustedHost if that request is wrapped by `auth()`.
 * Health and Auth.js routes must never enter this matcher.
 */
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  matcher: [
    '/((?!api/health|api/auth|api/imei|api/inventory|api/sales|api/returns|api/swaps|api/reports|sw\\.js|manifest\\.json|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
