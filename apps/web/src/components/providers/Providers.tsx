'use client';

import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';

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
        <SessionLocationSync />
        {children}
      </QueryClientProvider>
    </SessionProvider>
  );
}
