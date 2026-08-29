'use client';

import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from 'next-auth/react';
import { useAppStore, setOpsHydrating } from '@/lib/store';
import { subscribeOpsChanges, broadcastOpsChange } from '@/lib/persist';
import { inspectLedger } from '@/lib/ledgerIntegrity';
import { makeNotification } from '@/lib/ops';
import { localSnapshotDue, snapshotLocalBackup } from '@/lib/backup';
import { pruneSyncedOps } from '@/offline/sync-engine';

function SessionLocationSync() {
  const { data: session } = useSession();
  const setCurrentLocationId = useAppStore((s) => s.setCurrentLocationId);
  const setCurrentRole = useAppStore((s) => s.setCurrentRole);

  useEffect(() => {
    const locationId = session?.user?.locationId;
    if (locationId) {
      setCurrentLocationId(locationId);
    }
    if (session?.user?.role) {
      setCurrentRole(session.user.role);
    }
  }, [session?.user?.locationId, session?.user?.role, setCurrentLocationId, setCurrentRole]);

  return null;
}

function PersistGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let applyingRemote = false;
    let settled = false;
    const markReady = () => {
      if (settled) return;
      settled = true;
      setOpsHydrating(false);
      setReady(true);
    };
    setOpsHydrating(true);
    const failOpen = window.setTimeout(markReady, 4000);
    const unsubHydrate = useAppStore.persist.onFinishHydration(() => {
      window.clearTimeout(failOpen);
      markReady();
    });
    void Promise.resolve(useAppStore.persist.rehydrate())
      .catch((error) => {
        console.error('ATEOP rehydrate failed', error);
      })
      .finally(() => {
        window.clearTimeout(failOpen);
        markReady();
      });
    if (useAppStore.persist.hasHydrated()) markReady();
    const unsubRemote = subscribeOpsChanges(() => {
      applyingRemote = true;
      setOpsHydrating(true);
      void Promise.resolve(useAppStore.persist.rehydrate()).finally(() => {
        applyingRemote = false;
        setOpsHydrating(false);
      });
    });
    const unsubStore = useAppStore.subscribe(() => {
      if (applyingRemote) return;
      broadcastOpsChange();
    });
    return () => {
      window.clearTimeout(failOpen);
      unsubHydrate();
      unsubRemote();
      unsubStore();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    useAppStore.getState().scanOverdueDebts();
    const state = useAppStore.getState();
    const issues = inspectLedger({ devices: state.devices, salesOrders: state.salesOrders });
    if (!issues.length) return;
    const existing = new Set(
      state.notifications.filter((n) => n.title === 'Ledger integrity check').map((n) => n.body)
    );
    const fresh = issues
      .filter((issue) => !existing.has(issue.message))
      .map((issue) =>
        makeNotification({
          type: 'SYSTEM',
          title: 'Ledger integrity check',
          body: issue.message,
          icon: 'verified_user',
          href: issue.code === 'DUPLICATE_IMEI' ? '/devices' : '/sales',
        })
      );
    if (fresh.length) {
      useAppStore.setState({ notifications: [...fresh, ...state.notifications] });
    }
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    void pruneSyncedOps();
    if (localSnapshotDue()) void snapshotLocalBackup();
    const timer = window.setInterval(() => {
      if (localSnapshotDue()) void snapshotLocalBackup();
    }, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [ready]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-gray-50">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-brand-blue animate-pulse" />
          <p className="text-xs font-bold text-brand-gray-500">Loading operations ledger…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    void navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('ATEOP service worker failed', error);
    });
  }, []);

  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <QueryClientProvider client={queryClient}>
        <PersistGate>
          <SessionLocationSync />
          {children}
        </PersistGate>
      </QueryClientProvider>
    </SessionProvider>
  );
}
