'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { GlobalSearchModal } from '../search/GlobalSearchModal';

const AUTH_PATHS = ['/auth/'];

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
        <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto animate-md-fade-in min-w-0">
          {children}
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
};
