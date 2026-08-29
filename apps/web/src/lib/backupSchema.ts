import type {
  CashMovement,
  Customer,
  DayClose,
  Device,
  ExpenseRecord,
  Location,
  PlatformSettings,
  Product,
  PurchaseOrder,
  PurchaseReturn,
  RepairTicket,
  ReturnRecord,
  SalesOrder,
  Supplier,
  SwapDeal,
  Transfer,
} from '@abutwins/types';

export interface OpsBackupPayload {
  exportedAt?: string;
  organization: string;
  currentLocationId?: string;
  locations?: Location[];
  products?: Product[];
  devices: Device[];
  transfers?: Transfer[];
  salesOrders?: SalesOrder[];
  returns?: ReturnRecord[];
  repairs?: RepairTicket[];
  swaps?: SwapDeal[];
  expenses?: ExpenseRecord[];
  customers?: Customer[];
  suppliers?: Supplier[];
  purchaseOrders?: PurchaseOrder[];
  purchaseReturns?: PurchaseReturn[];
  cashMovements?: CashMovement[];
  dayCloses?: DayClose[];
  settings?: Partial<PlatformSettings>;
}

export function parseOpsBackup(raw: unknown): { payload?: OpsBackupPayload; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Backup file is not a JSON object.' };
  }
  const data = raw as Record<string, unknown>;
  if (typeof data.organization !== 'string' || !data.organization.trim()) {
    return { error: 'Backup is missing organization.' };
  }
  if (!Array.isArray(data.devices)) {
    return { error: 'Backup is missing a devices array.' };
  }
  return { payload: data as unknown as OpsBackupPayload };
}
