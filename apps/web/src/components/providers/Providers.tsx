'use client';

import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';
import { subscribeOpsChanges, broadcastOpsChange } from '@/lib/persist';

function SessionLocationSync() {
  const { data: session } = useSession();
  const setCurrentLocationId = useAppStore((s) => s.setCurrentLocationId);

  useEffect(() => {
    const locationId = session?.user?.locationId;
    if (locationId) {
      setCurrentLocationId(locationId);
    }
  }, [session?.user?.locationId, setCurrentLocationId]);

  return null;
}

function PersistGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let applyingRemote = false;
    const unsubHydrate = useAppStore.persist.onFinishHydration(() => setReady(true));
    void useAppStore.persist.rehydrate();
    if (useAppStore.persist.hasHydrated()) setReady(true);
    const unsubRemote = subscribeOpsChanges(() => {
      applyingRemote = true;
      void Promise.resolve(useAppStore.persist.rehydrate()).finally(() => {
        applyingRemote = false;
      });
    });
    const unsubStore = useAppStore.subscribe(() => {
      if (applyingRemote) return;
      broadcastOpsChange();
    });
    return () => {
      unsubHydrate();
      unsubRemote();
      unsubStore();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    useAppStore.getState().scanOverdueDebts();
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
