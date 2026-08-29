'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { downloadOpsBackup } from '@/lib/backup';
import { backupAgeMs, LAST_BACKUP_WARN_MS } from '@/lib/persist';
import { useOfflineSync } from '@/offline/useOfflineSync';

export function DurabilityBanner() {
  const { pendingCount } = useOfflineSync();
  const age = backupAgeMs();
  const [staleBackup, setStaleBackup] = useState(false);

  useEffect(() => {
    setStaleBackup(age == null || age > LAST_BACKUP_WARN_MS);
  }, [age]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (pendingCount <= 0) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pendingCount]);

  if (!staleBackup && pendingCount <= 0) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-semibold text-amber-900 flex flex-wrap items-center justify-center gap-3">
      {staleBackup && (
        <>
          <span>Export an ops backup — this tablet is the system of record.</span>
          <button type="button" className="underline font-bold" onClick={() => { downloadOpsBackup(); setStaleBackup(false); }}>
            Export now
          </button>
        </>
      )}
      {pendingCount > 0 && (
        <Link href="/sync" className="underline font-bold">
          {pendingCount} offline op{pendingCount === 1 ? '' : 's'} waiting to sync
        </Link>
      )}
    </div>
  );
}
