import { useAppStore } from './store';
import { parseOpsBackup, type OpsBackupPayload } from './backupSchema';
import { markOpsBackupExported } from './persist';

export type { OpsBackupPayload };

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
