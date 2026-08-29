import { useAppStore } from './store';
import { parseOpsBackup, type OpsBackupPayload } from './backupSchema';
import { markOpsBackupExported } from './persist';
import { offlineDb } from '@/offline/db';
import { idsToPrune, LOCAL_BACKUP_KEEP } from './durability';

export type { OpsBackupPayload };

export type LocalBackupMeta = { id: string; createdAt: string };

const LAST_LOCAL_SNAPSHOT_KEY = 'ateop-last-local-snapshot';
export const LOCAL_SNAPSHOT_INTERVAL_MS = 6 * 60 * 60 * 1000;

function backupSnapshot() {
  const state = useAppStore.getState();
  return {
    exportedAt: new Date().toISOString(),
    organization: 'org-abutwins-01',
    currentLocationId: state.currentLocationId,
    locations: state.locations,
    products: state.products,
    devices: state.devices,
    transfers: state.transfers,
    salesOrders: state.salesOrders,
    returns: state.returns,
    repairs: state.repairs,
    swaps: state.swaps,
    expenses: state.expenses,
    customers: state.customers,
    suppliers: state.suppliers,
    purchaseOrders: state.purchaseOrders,
    purchaseReturns: state.purchaseReturns,
    cashMovements: state.cashMovements,
    dayCloses: state.dayCloses,
    settings: state.settings,
  };
}

export function downloadOpsBackup(): void {
  if (typeof window === 'undefined') return;
  const payload = backupSnapshot();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ateop-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  markOpsBackupExported(payload.exportedAt);
}

export async function restoreOpsBackup(file: File): Promise<{ error?: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return { error: 'Backup file is not valid JSON.' };
  }
  const result = parseOpsBackup(parsed);
  if (result.error || !result.payload) {
    return { error: result.error || 'Backup file could not be restored.' };
  }
  useAppStore.getState().importBackup(result.payload);
  return {};
}

export async function snapshotLocalBackup(): Promise<LocalBackupMeta | null> {
  if (typeof window === 'undefined') return null;
  const payload = JSON.stringify(backupSnapshot());
  const row = { id: `bak-${Date.now()}`, createdAt: new Date().toISOString(), payload };
  await offlineDb.localBackups.put(row);
  const all = await offlineDb.localBackups.toArray();
  await Promise.all(idsToPrune(all, LOCAL_BACKUP_KEEP).map((id) => offlineDb.localBackups.delete(id)));
  localStorage.setItem(LAST_LOCAL_SNAPSHOT_KEY, row.createdAt);
  return { id: row.id, createdAt: row.createdAt };
}

export function localSnapshotDue(now = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  const raw = localStorage.getItem(LAST_LOCAL_SNAPSHOT_KEY);
  if (!raw) return true;
  const then = new Date(raw).getTime();
  if (Number.isNaN(then)) return true;
  return now - then >= LOCAL_SNAPSHOT_INTERVAL_MS;
}

export async function listLocalBackups(): Promise<LocalBackupMeta[]> {
  if (typeof window === 'undefined') return [];
  const rows = await offlineDb.localBackups.orderBy('createdAt').reverse().toArray();
  return rows.map((row) => ({ id: row.id, createdAt: row.createdAt }));
}

export async function restoreLocalBackup(id: string): Promise<{ error?: string }> {
  const row = await offlineDb.localBackups.get(id);
  if (!row) return { error: 'Snapshot not found on this tablet.' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.payload);
  } catch {
    return { error: 'Snapshot is not valid JSON.' };
  }
  const result = parseOpsBackup(parsed);
  if (result.error || !result.payload) {
    return { error: result.error || 'Snapshot could not be restored.' };
  }
  useAppStore.getState().importBackup(result.payload);
  return {};
}
