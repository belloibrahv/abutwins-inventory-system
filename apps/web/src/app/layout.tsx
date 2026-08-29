import type { Metadata } from 'next';
import { Poppins, Inter } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';
import { Providers } from '@/components/providers/Providers';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    template: '%s | Abu Twins ATEOP',
    default: 'Abu Twins Enterprise Operations Platform',
  },
  description:
    'Enterprise-grade inventory management, IMEI tracking, multi-branch operations, sales, returns, accounting, and audit platform for Abu Twins.',
  robots: { index: false, follow: false },
  manifest: '/manifest.json',
  applicationName: 'Abu Twins ATEOP',
  appleWebApp: {
    capable: true,
    title: 'ATEOP',
    statusBarStyle: 'default',
  },
  themeColor: '#2B44A8',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`}>
      <head>
        {/* Google Material Symbols Rounded */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body className="bg-brand-gray-50 text-brand-charcoal min-h-screen antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
