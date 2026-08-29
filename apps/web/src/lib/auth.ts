import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'abutwins-enterprise-secret-key-2026-production',
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const mockUsers: Record<string, any> = {
          'admin@abutwins.com': { id: 'usr-001', name: 'Alhaji Abubakar', email: 'admin@abutwins.com', role: 'CEO', organizationId: 'org-abutwins-01', locationId: 'loc-lag-hq' },
          'manager@abutwins.com': { id: 'usr-002', name: 'Branch Manager', email: 'manager@abutwins.com', role: 'BRANCH_MANAGER', organizationId: 'org-abutwins-01', locationId: 'loc-lag-store' },
          'cashier@abutwins.com': { id: 'usr-003', name: 'Fatima Usman', email: 'cashier@abutwins.com', role: 'CASHIER', organizationId: 'org-abutwins-01', locationId: 'loc-lag-store' },
          'auditor@abutwins.com': { id: 'usr-004', name: 'Audit Officer', email: 'auditor@abutwins.com', role: 'AUDITOR', organizationId: 'org-abutwins-01', locationId: 'loc-lag-hq' },
        };
        const user = mockUsers[credentials.email as string];
        if (user && credentials.password === 'abutwins2026') return user;
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.organizationId = (user as any).organizationId;
        token.locationId = (user as any).locationId;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role;
        (session.user as any).organizationId = token.organizationId;
        (session.user as any).locationId = token.locationId;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
    error: '/auth/login',
  },
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
});
