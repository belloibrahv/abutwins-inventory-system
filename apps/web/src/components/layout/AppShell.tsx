'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { GlobalSearchModal } from '../search/GlobalSearchModal';
import { useSession } from 'next-auth/react';
import { canAccessRoute } from '@/lib/rbac';

const AUTH_PATHS = ['/auth/'];

function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  if (status === 'loading') return <>{children}</>;
  if (session?.user?.role && !canAccessRoute(session.user.role, pathname)) {
    return (
      <div className="max-w-lg mx-auto mt-16 md-surface p-8 text-center space-y-2">
        <p className="text-sm font-black text-brand-charcoal">Access restricted</p>
        <p className="text-xs text-brand-gray-500">
          Your role ({session.user.role.replace(/_/g, ' ')}) cannot open this workspace. Ask an administrator if you need it.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-brand-gray-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:m-2 focus:rounded-lg focus:bg-brand-blue focus:px-3 focus:py-2 focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>
      <Header onMenuClick={() => setNavOpen(true)} />
      <div className="flex-1 flex overflow-hidden relative">
        {navOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-40 bg-brand-charcoal/50 backdrop-blur-sm md:hidden"
            onClick={() => setNavOpen(false)}
          />
        )}
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto animate-md-fade-in min-w-0">
          <RouteGuard>{children}</RouteGuard>
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
};
