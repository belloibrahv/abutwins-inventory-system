'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { offlineDb } from './db';
import { getPendingOperations, markOperationSynced, markOperationConflict } from './sync-engine';
import type { OfflineOperation } from '@abutwins/types';

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Live queries from Dexie
  const pendingCount = useLiveQuery(() => 
    offlineDb.offlineQueue.where('syncStatus').equals('PENDING').count()
  ) ?? 0;

  const conflictCount = useLiveQuery(() =>
    offlineDb.syncConflicts.where('resolutionStatus').equals('PENDING_REVIEW').count()
  ) ?? 0;

  const syncQueue = useLiveQuery(() =>
    offlineDb.offlineQueue.orderBy('sequenceNumber').reverse().toArray()
  ) ?? [];

  const conflicts = useLiveQuery(() =>
    offlineDb.syncConflicts.toArray()
  ) ?? [];

  // Listen to browser online/offline events
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);

      const handleOnline = () => {
        setIsOnline(true);
        triggerSync();
      };
      const handleOffline = () => setIsOnline(false);

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (isSyncing) return;
    setIsSyncing(true);

    try {
      const pending = await getPendingOperations();
      for (const op of pending) {
        // Simulated network delay & server validation
        await new Promise((res) => setTimeout(res, 600));

        // Test conflict condition simulation: if payload has conflict test flag
        if ((op.payload as any)?.simulateConflict) {
          await markOperationConflict(
            op.operationId,
            'DEVICE_ALREADY_SOLD',
            { imei1: (op.payload as any).imei1, serverStatus: 'SOLD', soldAt: '2026-08-25T14:10:00Z' },
            op.payload
          );
        } else {
          await markOperationSynced(op.operationId);
        }
      }
      setLastSyncTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing]);

  const toggleSimulatedOffline = () => {
    setIsOnline((prev) => !prev);
  };

  return {
    isOnline,
    isSyncing,
    pendingCount,
    conflictCount,
    syncQueue,
    conflicts,
    lastSyncTime,
    triggerSync,
    toggleSimulatedOffline,
  };
}
