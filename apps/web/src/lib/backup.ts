import { useAppStore } from './store';

export function downloadOpsBackup(): void {
  if (typeof window === 'undefined') return;
  const state = useAppStore.getState();
  const payload = {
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
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ateop-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
