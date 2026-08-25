import type { Metadata } from 'next';
import { Poppins, Inter } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/layout/AppShell';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Abu Twins Softskills Investment — Inventory & Operations Platform',
  description:
    'Authoritative serialized inventory, IMEI tracking, warehouse transfers, sales, and offline-synchronized logistics platform.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`}>
      <body className="bg-brand-gray-50 text-brand-charcoal min-h-screen">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
