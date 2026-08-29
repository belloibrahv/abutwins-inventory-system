import { offlineDb } from './db';
import type { OfflineOperation, OfflineOperationType, SyncStatus, Device, StockMovement } from '@abutwins/types';
import { conflictResolutionPatch, type ConflictResolution } from '@/lib/syncResolve';
import { RETAIN_SYNCED_OPS, syncedIdsToDrop } from '@/lib/durability';

// Sequence counter
let localSequence = 0;

export function generateOperationId(locationCode: string = 'LAG'): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `OFF-${locationCode}-${dateStr}-${rand}`;
}

export async function enqueueOfflineOperation<T>(
  operationType: OfflineOperationType,
  payload: T,
  context: {
    clientDeviceId?: string;
    organizationId: string;
    locationId: string;
    userId: string;
    userName: string;
  }
): Promise<OfflineOperation<T>> {
  localSequence++;
  const operationId = generateOperationId('LAG');
  const operation: OfflineOperation<T> = {
    operationId,
    clientDeviceId: context.clientDeviceId || 'BROWSER-CLIENT-01',
    organizationId: context.organizationId,
    locationId: context.locationId,
    userId: context.userId,
    userName: context.userName,
    operationType,
    payload,
    createdAtClient: new Date().toISOString(),
    sequenceNumber: localSequence,
    syncStatus: 'PENDING',
    syncAttempts: 0,
  };

  await offlineDb.offlineQueue.put(operation);
  return operation;
}

export async function getPendingOperationsCount(): Promise<number> {
  return await offlineDb.offlineQueue
    .where('syncStatus')
    .equals('PENDING')
    .count();
}

export async function getPendingOperations(): Promise<OfflineOperation[]> {
  return await offlineDb.offlineQueue
    .where('syncStatus')
    .equals('PENDING')
    .toArray();
}

export async function markOperationSynced(operationId: string): Promise<void> {
  await offlineDb.offlineQueue.update(operationId, {
    syncStatus: 'SYNCED',
  });
  await pruneSyncedOps();
}

export async function pruneSyncedOps(keep = RETAIN_SYNCED_OPS): Promise<number> {
  const ops = await offlineDb.offlineQueue.toArray();
  const drop = syncedIdsToDrop(ops, keep);
  if (!drop.length) return 0;
  await offlineDb.offlineQueue.bulkDelete(drop);
  return drop.length;
}

export async function markOperationConflict(
  operationId: string,
  conflictType: string,
  serverState: any,
  clientPayload: any
): Promise<void> {
  await offlineDb.offlineQueue.update(operationId, {
    syncStatus: 'CONFLICT',
    lastErrorMessage: `Conflict detected: ${conflictType}`,
  });

  await offlineDb.syncConflicts.add({
    operationId,
    conflictType,
    serverState,
    clientPayload,
    detectedAt: new Date().toISOString(),
    resolutionStatus: 'PENDING_REVIEW',
  });
}

export async function applyConflictResolution(
  conflictId: number,
  resolution: ConflictResolution,
  notes?: string
): Promise<{ error?: string }> {
  const row = await offlineDb.syncConflicts.get(conflictId);
  if (!row) return { error: 'Conflict not found.' };
  const patch = conflictResolutionPatch(resolution);
  await offlineDb.syncConflicts.update(conflictId, {
    resolutionStatus: patch.resolutionStatus,
    notes: notes || patch.note,
  });
  await offlineDb.offlineQueue.update(row.operationId, {
    syncStatus: patch.operationStatus,
    lastErrorMessage: patch.note,
  });
  return {};
}
