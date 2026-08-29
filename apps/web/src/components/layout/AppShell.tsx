'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { GlobalSearchModal } from '../search/GlobalSearchModal';
import { OpsErrorBoundary } from '../common/OpsErrorBoundary';
import { DurabilityBanner } from '../common/DurabilityBanner';
import { useSession, signOut } from 'next-auth/react';
import { canAccessRoute, canWrite } from '@/lib/rbac';
import { useAppStore } from '@/lib/store';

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

function IdleTimeout() {
  const minutes = useAppStore((s) => s.settings.sessionTimeoutMinutes);
  const { status } = useSession();

  useEffect(() => {
    if (status !== 'authenticated' || !minutes) return;
    let timer = 0;
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void signOut({ callbackUrl: '/auth/login' });
      }, minutes * 60 * 1000);
    };
    bump();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown'];
    events.forEach((event) => window.addEventListener(event, bump));
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, bump));
    };
  }, [minutes, status]);

  return null;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [navOpen, setNavOpen] = useState(false);
  const isAuthPage = AUTH_PATHS.some((p) => pathname.startsWith(p));
  const viewOnly = session?.user?.role ? !canWrite(session.user.role) : false;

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
      {viewOnly && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-bold text-amber-800">
          Auditor view-only session — you can inspect records and approve requests, but cannot post sales, stock, or ledgers.
        </div>
      )}
      <DurabilityBanner />
      <IdleTimeout />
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
          <OpsErrorBoundary>
            <RouteGuard>{children}</RouteGuard>
          </OpsErrorBoundary>
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
};
