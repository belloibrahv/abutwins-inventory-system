'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { offlineDb } from './db';
import { getPendingOperations, markOperationSynced, markOperationConflict, applyConflictResolution } from './sync-engine';
import type { OfflineOperation } from '@abutwins/types';
import type { ConflictResolution } from '@/lib/syncResolve';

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
      if (pending.length === 0) {
        setIsSyncing(false);
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
      const response = await fetch(`${apiUrl}/sync/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientDeviceId: 'BROWSER-CLIENT-01',
          organizationId: 'org-abutwins-01',
          operations: pending,
        }),
      });

      if (!response.ok) {
        throw new Error(`Sync server responded with status: ${response.status}`);
      }

      const syncResult = await response.json();
      
      // Process result list mapping
      // Standard NestJS response wrapper structure from TransformInterceptor
      const resultData = syncResult?.data || syncResult;
      
      if (resultData?.results) {
        for (const res of resultData.results) {
          if (res.status === 'SYNCED') {
            await markOperationSynced(res.operationId);
          } else if (res.status === 'CONFLICT') {
            await markOperationConflict(
              res.operationId,
              res.conflict?.conflictType || 'DEVICE_ALREADY_SOLD',
              res.conflict?.serverState || {},
              res.conflict?.clientPayload || {}
            );
          }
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

  const resolveConflict = useCallback(async (conflictId: number, resolution: ConflictResolution) => {
    await applyConflictResolution(conflictId, resolution);
  }, []);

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
    resolveConflict,
  };
}
