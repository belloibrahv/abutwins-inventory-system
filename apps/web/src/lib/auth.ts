import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';

const DEMO_USERS: Record<
  string,
  {
    id: string;
    name: string;
    email: string;
    role: string;
    organizationId: string;
    locationId: string;
  }
> = {
  'admin@abutwins.com': {
    id: 'usr-001',
    name: 'Alhaji Abubakar',
    email: 'admin@abutwins.com',
    role: 'CEO',
    organizationId: 'org-abutwins-01',
    locationId: 'loc-lag-wh',
  },
  'manager@abutwins.com': {
    id: 'usr-002',
    name: 'Aisha Bello',
    email: 'manager@abutwins.com',
    role: 'BRANCH_MANAGER',
    organizationId: 'org-abutwins-01',
    locationId: 'loc-ikj-store',
  },
  'cashier@abutwins.com': {
    id: 'usr-003',
    name: 'Fatima Usman',
    email: 'cashier@abutwins.com',
    role: 'CASHIER',
    organizationId: 'org-abutwins-01',
    locationId: 'loc-ikj-store',
  },
  'auditor@abutwins.com': {
    id: 'usr-004',
    name: 'Chinedu Okonkwo',
    email: 'auditor@abutwins.com',
    role: 'AUDITOR',
    organizationId: 'org-abutwins-01',
    locationId: 'loc-lag-wh',
  },
  'accounts@abutwins.com': {
    id: 'usr-005',
    name: 'Ngozi Adeyemi',
    email: 'accounts@abutwins.com',
    role: 'ACCOUNTANT',
    organizationId: 'org-abutwins-01',
    locationId: 'loc-lag-wh',
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = DEMO_USERS[credentials.email as string];
        if (user && credentials.password === 'abutwins2026') return user;
        return null;
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.organizationId = user.organizationId;
        token.locationId = user.locationId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) || '';
        session.user.role = (token.role as string) || '';
        session.user.organizationId = (token.organizationId as string) || '';
        session.user.locationId = (token.locationId as string) || '';
      }
      return session;
    },
  },
});
