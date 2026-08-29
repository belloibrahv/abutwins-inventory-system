import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Device,
  Product,
  Location,
  Transfer,
  SalesOrder,
  ReturnRecord,
  RepairTicket,
  AuditEvent,
  DeviceCondition,
  DeviceStatus,
  SwapDeal,
  ExpenseRecord,
  ExpenseCategory,
  Customer,
  Supplier,
  ApprovalRequest,
  ApprovalStatus,
  AppNotification,
  NotificationType,
  CashMovement,
  WhatsAppConfig,
  PurchaseOrder,
  PurchaseOrderStatus,
  GoodsReceipt,
  InventoryCount,
  LocationType,
  PurchaseReturn,
  DayClose,
  TillCount,
  PlatformSettings,
} from '@abutwins/types';
import { paymentToCashAccount } from './whatsapp';
import { makeApproval, makeNotification, newId } from './ops';
import { phonesMatch } from './format';
import { dexieStateStorage } from './persist';
import { isValidLuhn, normalizeImei } from '@abutwins/validation';
import { historyEntry, prependHistory } from './timeline';
import { enqueueOfflineOperation } from '@/offline/sync-engine';
import { businessDateLagos, tillExpected } from './accounting';
import { belowCostError, expenseNeedsApproval, refundNeedsApproval } from './policy';
import type { OpsBackupPayload } from './backupSchema';
import { readAuditContext, stampNewestAudit, unsellableDeviceError, capOpsSlice, transferableDeviceError, saleLocationError } from './durability';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  orgName: 'Abu Twins Softskills Investment Ltd',
  currency: 'NGN',
  timezone: 'Africa/Lagos',
  lowStockThreshold: 5,
  requireImeiValidation: true,
  allowNegativeStock: false,
  allowBelowMinPrice: false,
  belowMinRequiresApproval: true,
  defaultPaymentMethod: 'TRANSFER',
  expenseThreshold: 200000,
  refundThreshold: 500000,
  adjustmentRequiresApproval: true,
  lowStockNotif: true,
  approvalNotif: true,
  transferNotif: true,
  debtOverdueNotif: true,
  sessionTimeoutMinutes: 30,
};

let hydrating = false;
let writeBypass = false;

export function setOpsHydrating(value: boolean): void {
  hydrating = value;
}
import {
  mockDevices,
  mockProducts,
  mockLocations,
  mockCurrentUser,
  mockTransfers,
  mockSalesOrders,
  mockReturns,
  mockRepairs,
  mockAuditEvents,
  mockDeviceHistories,
  mockSwapDeals,
  mockExpenses,
  mockCustomers,
  mockSuppliers,
  mockApprovals,
  mockNotifications,
  mockCashMovements,
  mockWhatsAppConfig,
  mockPurchaseOrders,
  mockGoodsReceipts,
  mockInventoryCounts,
  mockPurchaseReturns,
} from './mockData';

interface AppState {
  currentLocationId: string;
  locations: Location[];
  products: Product[];
  devices: Device[];
  transfers: Transfer[];
  salesOrders: SalesOrder[];
  returns: ReturnRecord[];
  repairs: RepairTicket[];
  auditEvents: AuditEvent[];
  deviceHistories: Record<string, any[]>;
  swaps: SwapDeal[];
  expenses: ExpenseRecord[];
  customers: Customer[];
  suppliers: Supplier[];
  approvals: ApprovalRequest[];
  notifications: AppNotification[];
  cashMovements: CashMovement[];
  whatsapp: WhatsAppConfig;
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  inventoryCounts: InventoryCount[];
  purchaseReturns: PurchaseReturn[];
  dayCloses: DayClose[];
  settings: PlatformSettings;
  currentRole: string;
  isSearchOpen: boolean;
  searchQuery: string;

  // Actions
  setCurrentLocationId: (locationId: string) => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setCurrentRole: (role: string) => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  importBackup: (payload: OpsBackupPayload) => void;

  // Domain Actions
  receiveDevices: (params: {
    productId: string;
    imeis: string[];
    condition: DeviceCondition;
    costPrice: number;
    sellingPrice: number;
    locationId: string;
  }) => { success: boolean; addedCount: number; duplicates: string[] };

  createTransfer: (params: {
    fromLocationId: string;
    toLocationId: string;
    deviceIds: string[];
    notes?: string;
  }) => { transfer?: Transfer; error?: string };

  receiveTransfer: (transferId: string, scannedImeis: string[]) => void;

  completeSale: (params: {
    customerId: string;
    customerName: string;
    customerPhone: string;
    items: Array<{ productId: string; deviceId: string; price: number }>;
    paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT';
    locationId: string;
    priceOverrideAuthorized?: boolean;
  }) => { sale?: SalesOrder; error?: string };

  processReturn: (params: {
    salesOrderId: string;
    salesOrderRef: string;
    customerId: string;
    customerName: string;
    deviceId: string;
    productId: string;
    productName: string;
    expectedImei: string;
    scannedImei: string;
    reason: string;
    condition: DeviceCondition;
    disposition?: any;
    overrideReason?: string;
  }) => ReturnRecord;

  createRepairTicket: (params: {
    deviceId: string;
    imei1: string;
    productName: string;
    reportedProblem: string;
    technicianUserName?: string;
  }) => RepairTicket;

  completeRepairQC: (ticketId: string, passed: boolean, notes: string) => void;
  advanceRepairStatus: (ticketId: string, diagnosisNotes?: string) => void;
  collectRepair: (ticketId: string) => void;

  addLocation: (params: {
    name: string;
    code: string;
    type: LocationType;
    city: string;
    state?: string;
    address?: string;
    managerName?: string;
  }) => Location;

  createPurchaseOrder: (params: {
    supplierId: string;
    destinationLocationId: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    notes?: string;
  }) => { order?: PurchaseOrder; error?: string };

  approvePurchaseOrder: (purchaseOrderId: string) => void;

  receivePurchaseOrder: (params: {
    purchaseOrderId: string;
    productId: string;
    imeis: string[];
    condition: DeviceCondition;
  }) => { success: boolean; addedCount: number; duplicates: string[]; error?: string };

  submitStockCount: (params: {
    locationId: string;
    scannedImeis: string[];
    adjustmentReason: string;
  }) => InventoryCount;

  logPriceOverride: (params: {
    productName: string;
    imei: string;
    salePrice: number;
    costPrice: number;
    requestedByUserName: string;
  }) => void;

  createPurchaseReturn: (params: {
    supplierId: string;
    supplierName: string;
    deviceId: string;
    returnReason: PurchaseReturn['items'][number]['returnReason'];
    resolutionType: NonNullable<PurchaseReturn['resolutionType']>;
    notes?: string;
    purchaseOrderId?: string;
    purchaseOrderRef?: string;
  }) => PurchaseReturn;

  settlePurchaseReturn: (id: string) => void;

  closeTill: (params: {
    counted: TillCount;
    notes?: string;
  }) => { close?: DayClose; error?: string };

  scanOverdueDebts: () => void;

  addCustomer: (params: { name: string; phone: string; email?: string; address?: string }) => Customer;
  recordCustomerPayment: (customerId: string, amount: number) => void;
  addSupplier: (params: {
    name: string;
    contactPerson?: string;
    email?: string;
    phone?: string;
    address?: string;
  }) => Supplier;

  completeSwap: (params: {
    customerName: string;
    customerPhone: string;
    locationId: string;
    tradeIn: SwapDeal['tradeIn'];
    outgoingDeviceId: string;
    sellingPrice: number;
    processingFee: number;
    amountPaid: number;
    paymentMethod: SwapDeal['paymentMethod'];
    isPriceOverridden?: boolean;
    handledByUserName?: string;
  }) => { swap?: SwapDeal; error?: string };

  recordExpense: (params: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    locationId: string;
    beneficiaryName: string;
    paymentMethod: ExpenseRecord['paymentMethod'];
    receiptNumber?: string;
    description?: string;
    effectiveDate: string;
    recordedByUserName?: string;
  }) => ExpenseRecord;

  respondToApproval: (
    id: string,
    status: Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>,
    notes: string
  ) => { error?: string };
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateWhatsappConfig: (patch: Partial<WhatsAppConfig>) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (rawSet, get) => {
      const set: typeof rawSet = (partial, replace) => {
        if (hydrating || writeBypass) {
          return rawSet(partial as never, replace as never);
        }
        if (get().currentRole === 'AUDITOR') {
          const next =
            typeof partial === 'function'
              ? (partial as (state: AppState) => Partial<AppState>)(get())
              : partial;
          const keys = next && typeof next === 'object' ? Object.keys(next as object) : [];
          const allowed = keys.every((key) =>
            ['notifications', 'currentLocationId', 'isSearchOpen', 'searchQuery', 'currentRole'].includes(key)
          );
          if (!allowed) return;
        }
        const apply = (next: unknown) => {
          if (!next || typeof next !== 'object') return next;
          const obj = { ...(next as Record<string, unknown>) };
          if (Array.isArray(obj.auditEvents)) {
            obj.auditEvents = stampNewestAudit(obj.auditEvents as AuditEvent[], readAuditContext());
          }
          return capOpsSlice(obj);
        };
        if (typeof partial === 'function') {
          return rawSet(((state: AppState) => apply((partial as (s: AppState) => Partial<AppState>)(state))) as never, replace as never);
        }
        return rawSet(apply(partial) as never, replace as never);
      };
      return {
  currentLocationId: 'loc-lag-wh',
  locations: mockLocations,
  products: mockProducts,
  devices: mockDevices,
  transfers: mockTransfers,
  salesOrders: mockSalesOrders,
  returns: mockReturns,
  repairs: mockRepairs,
  auditEvents: mockAuditEvents,
  deviceHistories: mockDeviceHistories,
  swaps: mockSwapDeals as SwapDeal[],
  expenses: mockExpenses as ExpenseRecord[],
  customers: mockCustomers,
  suppliers: mockSuppliers,
  approvals: mockApprovals,
  notifications: mockNotifications,
  cashMovements: mockCashMovements as CashMovement[],
  whatsapp: mockWhatsAppConfig,
  purchaseOrders: mockPurchaseOrders,
  goodsReceipts: mockGoodsReceipts,
  inventoryCounts: mockInventoryCounts,
  purchaseReturns: mockPurchaseReturns as PurchaseReturn[],
  dayCloses: [] as DayClose[],
  settings: DEFAULT_PLATFORM_SETTINGS,
  currentRole: '',
  isSearchOpen: false,
  searchQuery: '',

  setCurrentLocationId: (locationId: string) => set({ currentLocationId: locationId }),
  setSearchOpen: (open: boolean) => set({ isSearchOpen: open }),
  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setCurrentRole: (role: string) => set({ currentRole: role }),
  updateSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),

  importBackup: (payload) => {
    const state = get();
    writeBypass = true;
    try {
      set(
        capOpsSlice({
          currentLocationId: payload.currentLocationId || state.currentLocationId,
          locations: payload.locations ?? state.locations,
          products: payload.products ?? state.products,
          devices: payload.devices,
          transfers: payload.transfers ?? state.transfers,
          salesOrders: payload.salesOrders ?? state.salesOrders,
          returns: payload.returns ?? state.returns,
          repairs: payload.repairs ?? state.repairs,
          swaps: payload.swaps ?? state.swaps,
          expenses: payload.expenses ?? state.expenses,
          customers: payload.customers ?? state.customers,
          suppliers: payload.suppliers ?? state.suppliers,
          purchaseOrders: payload.purchaseOrders ?? state.purchaseOrders,
          purchaseReturns: payload.purchaseReturns ?? state.purchaseReturns,
          cashMovements: payload.cashMovements ?? state.cashMovements,
          dayCloses: payload.dayCloses ?? state.dayCloses,
          settings: { ...DEFAULT_PLATFORM_SETTINGS, ...(payload.settings || {}) },
        })
      );
    } finally {
      writeBypass = false;
    }
  },

  receiveDevices: ({ productId, imeis, condition, costPrice, sellingPrice, locationId }) => {
    const state = get();
    const product = state.products.find((p) => p.id === productId);
    const location = state.locations.find((l) => l.id === locationId);
    if (!product || !location) {
      return { success: false, addedCount: 0, duplicates: [] };
    }

    const duplicates: string[] = [];
    const validImeis: string[] = [];

    imeis.forEach((raw) => {
      const imei = normalizeImei(raw);
      if (state.settings.requireImeiValidation && !isValidLuhn(imei)) {
        duplicates.push(imei);
        return;
      }
      const exists = state.devices.some((d) => d.imei1 === imei || d.imei2 === imei);
      if (exists) {
        duplicates.push(imei);
      } else {
        validImeis.push(imei);
      }
    });

    if (validImeis.length === 0) {
      return { success: false, addedCount: 0, duplicates };
    }

    const newDevices: Device[] = validImeis.map((imei, idx) => ({
      id: `dev-${Date.now()}-${idx}`,
      organizationId: 'org-abutwins-01',
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      brandName: product.brandName,
      imei1: imei,
      serialNumber: `AT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      barcode: product.barcode,
      status: 'AVAILABLE',
      condition,
      currentLocationId: location.id,
      currentLocationName: location.name,
      ownershipType: 'OWNED',
      costPrice: costPrice || product.defaultCostPrice,
      sellingPrice: sellingPrice || product.defaultSellingPrice,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const audit: AuditEvent = {
      eventId: `aud-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      actorUserId: mockCurrentUser.id,
      actorUserName: mockCurrentUser.name,
      actorRole: mockCurrentUser.role,
      action: 'DEVICES_RECEIVED',
      entityType: 'DEVICE',
      entityId: newDevices[0].id,
      after: { count: newDevices.length, imeis: validImeis, location: location.name },
      reason: 'Goods Receipt Processing',
      correlationId: `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    set({
      devices: [...newDevices, ...state.devices],
      auditEvents: [audit, ...state.auditEvents],
      deviceHistories: newDevices.reduce(
        (histories, device) =>
          prependHistory(
            histories,
            device.id,
            historyEntry(device.id, 'RECEIVED', 'AVAILABLE', {
              toLocationId: location.id,
              toLocationName: location.name,
              referenceType: 'RECEIPT',
              notes: 'Physical intake with Luhn validation',
            })
          ),
        state.deviceHistories
      ),
    });

    void enqueueOfflineOperation(
      'OFFLINE_RECEIVE_DEVICE',
      { imeis: validImeis, productId, locationId, condition },
      {
        organizationId: 'org-abutwins-01',
        locationId,
        userId: mockCurrentUser.id,
        userName: mockCurrentUser.name,
      }
    );

    return { success: true, addedCount: newDevices.length, duplicates };
  },

  createTransfer: ({ fromLocationId, toLocationId, deviceIds, notes }) => {
    const state = get();
    const fromLoc = state.locations.find((l) => l.id === fromLocationId);
    const toLoc = state.locations.find((l) => l.id === toLocationId);
    if (!fromLoc || !toLoc) return { error: 'Origin or destination hub was not found.' };
    if (fromLocationId === toLocationId) return { error: 'Source and destination cannot be the same hub.' };
    const blocked = deviceIds
      .map((id) => {
        const device = state.devices.find((d) => d.id === id);
        const error = transferableDeviceError(device, fromLocationId);
        return error ? `${error} (${device?.imei1 || id})` : null;
      })
      .find(Boolean);
    if (blocked) return { error: blocked };
    const selectedDevices = state.devices.filter((d) => deviceIds.includes(d.id));

    const transferNum = `TRF-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTransfer: Transfer = {
      id: `trf-${Date.now()}`,
      referenceNumber: transferNum,
      organizationId: 'org-abutwins-01',
      fromLocationId,
      fromLocationName: fromLoc?.name || 'Unknown',
      toLocationId,
      toLocationName: toLoc?.name || 'Unknown',
      status: 'DRAFT',
      deviceIds,
      devices: selectedDevices.map((d) => ({
        deviceId: d.id,
        imei1: d.imei1,
        productName: d.productName,
        isReceivedAtDestination: false,
      })),
      totalExpectedUnits: selectedDevices.length,
      totalReceivedUnits: 0,
      hasDiscrepancy: false,
      createdAt: new Date().toISOString(),
    };

    const approval = makeApproval({
      type: 'TRANSFER',
      subject: `Transfer ${transferNum}`,
      description: `${selectedDevices.length} unit(s) ${fromLoc?.name} → ${toLoc?.name}`,
      entityType: 'TRANSFER',
      entityId: newTransfer.id,
      entityRef: transferNum,
      requestedByUserName: mockCurrentUser.name,
      assignedToUserName: 'Branch Manager',
      priority: selectedDevices.length >= 10 ? 'HIGH' : 'MEDIUM',
    });

    const notify = makeNotification({
      type: 'TRANSFER_REQUEST',
      title: 'Transfer awaiting approval',
      body: approval.description,
      icon: 'swap_horiz',
      href: '/approvals',
    });

    const audit: AuditEvent = {
      eventId: `aud-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      actorUserId: mockCurrentUser.id,
      actorUserName: mockCurrentUser.name,
      actorRole: mockCurrentUser.role,
      action: 'TRANSFER_REQUESTED',
      entityType: 'TRANSFER',
      entityId: newTransfer.id,
      after: { transferRef: transferNum, deviceCount: deviceIds.length, status: 'DRAFT' },
      reason: notes || 'Stock redistribution pending approval',
      correlationId: `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    set({
      transfers: [newTransfer, ...state.transfers],
      auditEvents: [audit, ...state.auditEvents],
      approvals: [approval, ...state.approvals],
      notifications: [notify, ...state.notifications],
    });

    return { transfer: newTransfer };
  },

  receiveTransfer: (transferId, scannedImeis) => {
    const state = get();
    const transfer = state.transfers.find((t) => t.id === transferId);
    if (!transfer) return;

    const toLoc = state.locations.find((l) => l.id === transfer.toLocationId);
    const expectedImeis = transfer.devices.map((d) => d.imei1);
    const receivedCount = scannedImeis.filter((imei) => expectedImeis.includes(imei)).length;
    const hasDiscrepancy = receivedCount !== expectedImeis.length;

    const updatedTransfers = state.transfers.map((t) => {
      if (t.id === transferId) {
        return {
          ...t,
          status: (hasDiscrepancy ? 'DISCREPANCY' : 'RECEIVED') as any,
          totalReceivedUnits: receivedCount,
          hasDiscrepancy,
          discrepancyNotes: hasDiscrepancy
            ? `Discrepancy: Received ${receivedCount} of ${expectedImeis.length} devices.`
            : undefined,
          receivedByUserId: mockCurrentUser.id,
          receivedByUserName: mockCurrentUser.name,
          receivedAt: new Date().toISOString(),
        };
      }
      return t;
    });

    // Update scanned devices to AVAILABLE at destination
    const updatedDevices = state.devices.map((d) => {
      if (scannedImeis.includes(d.imei1)) {
        return {
          ...d,
          status: 'AVAILABLE' as DeviceStatus,
          currentLocationId: transfer.toLocationId,
          currentLocationName: toLoc?.name || 'Destination Location',
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    set({
      transfers: updatedTransfers,
      devices: updatedDevices,
      deviceHistories: transfer.devices.reduce(
        (histories, d) =>
          scannedImeis.includes(d.imei1)
            ? prependHistory(
                histories,
                d.deviceId,
                historyEntry(d.deviceId, 'TRANSFERRED', 'AVAILABLE', {
                  toLocationId: transfer.toLocationId,
                  toLocationName: toLoc?.name,
                  referenceType: 'TRANSFER',
                  referenceCode: transfer.referenceNumber,
                })
              )
            : histories,
        state.deviceHistories
      ),
    });
  },

  completeSale: ({
    customerId,
    customerName,
    customerPhone,
    items,
    paymentMethod,
    locationId,
    priceOverrideAuthorized,
  }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === locationId);
    const totalAmount = items.reduce((sum, item) => sum + item.price, 0);
    const belowCost = items.some((item) => {
      const device = state.devices.find((d) => d.id === item.deviceId);
      return !!device && item.price < device.costPrice;
    });
    const floorError = belowCostError({
      belowCost,
      allowBelowMinPrice: state.settings.allowBelowMinPrice,
      belowMinRequiresApproval: state.settings.belowMinRequiresApproval,
      overrideAuthorized: !!priceOverrideAuthorized,
    });
    if (floorError) return { error: floorError };
    const unsellable = items
      .map((item) => {
        const device = state.devices.find((d) => d.id === item.deviceId);
        const error = unsellableDeviceError(device?.status);
        return error ? `${error} (${device?.imei1 || item.deviceId})` : null;
      })
      .find(Boolean);
    if (unsellable) return { error: unsellable };
    const wrongBranch = items
      .map((item) => {
        const device = state.devices.find((d) => d.id === item.deviceId);
        const error = saleLocationError(device?.currentLocationId, locationId);
        return error ? `${error} (${device?.imei1 || item.deviceId})` : null;
      })
      .find(Boolean);
    if (wrongBranch) return { error: wrongBranch };
    const matchedCustomer = state.customers.find((c) => phonesMatch(c.phone, customerPhone));
    const resolvedCustomerId = matchedCustomer?.id || customerId;

    if (paymentMethod === 'CREDIT') {
      const limit = matchedCustomer?.creditLimit ?? 500000;
      const outstanding = matchedCustomer?.outstanding ?? 0;
      if (outstanding + totalAmount > limit) {
        return {
          error: `CREDIT LIMIT EXCEEDED: ${customerName} has ₦${outstanding.toLocaleString()} outstanding against a ₦${limit.toLocaleString()} limit. Remaining headroom: ₦${Math.max(0, limit - outstanding).toLocaleString()}.`,
        };
      }
    }

    const saleNum = `SO-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    const deviceIds = items.map((i) => i.deviceId);

    const newSale: SalesOrder = {
      id: `so-${Date.now()}`,
      referenceNumber: saleNum,
      organizationId: 'org-abutwins-01',
      customerId: resolvedCustomerId,
      customerName,
      customerPhone,
      locationId,
      locationName: location?.name || 'Retail Store',
      status: 'DISPATCHED',
      items: items.map((item) => {
        const dev = state.devices.find((d) => d.id === item.deviceId);
        return {
          productId: item.productId,
          productName: dev?.productName || 'Device',
          deviceId: item.deviceId,
          imei1: dev?.imei1 || '',
          price: item.price,
        };
      }),
      totalAmount,
      currency: 'NGN',
      paymentMethod,
      salesStaffUserId: mockCurrentUser.id,
      salesStaffUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
    };

    // Mark devices as SOLD
    const updatedDevices = state.devices.map((d) => {
      if (deviceIds.includes(d.id)) {
        return {
          ...d,
          status: 'SOLD' as DeviceStatus,
          ownershipType: 'CUSTOMER' as any,
          customerId: resolvedCustomerId,
          customerName,
          saleOrderId: newSale.id,
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    const audit: AuditEvent = {
      eventId: `aud-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      actorUserId: mockCurrentUser.id,
      actorUserName: mockCurrentUser.name,
      actorRole: mockCurrentUser.role,
      action: 'DEVICE_SOLD',
      entityType: 'SALE',
      entityId: newSale.id,
      after: { referenceNumber: saleNum, totalAmount, customerName },
      reason: 'POS Sale Completion',
      correlationId: `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    const creditDelta = paymentMethod === 'CREDIT' ? totalAmount : 0;
    let customers = matchedCustomer
      ? state.customers.map((c) =>
          c.id === matchedCustomer.id
            ? {
                ...c,
                totalPurchases: (c.totalPurchases || 0) + totalAmount,
                outstanding: (c.outstanding || 0) + creditDelta,
              }
            : c
        )
      : [
          {
            id: resolvedCustomerId,
            organizationId: 'org-abutwins-01',
            name: customerName,
            phone: customerPhone,
            totalPurchases: totalAmount,
            outstanding: creditDelta,
            creditLimit: 500000,
            status: 'ACTIVE' as const,
            createdAt: new Date().toISOString(),
          },
          ...state.customers,
        ];

    const lowStockAlerts = items.flatMap((item) => {
      const product = state.products.find((p) => p.id === item.productId);
      if (!product) return [];
      const remaining = updatedDevices.filter(
        (d) =>
          d.productId === item.productId &&
          d.currentLocationId === locationId &&
          (d.status === 'AVAILABLE' || d.status === 'AT_STORE')
      ).length;
      if (remaining > product.lowStockThreshold) return [];
      return [
        makeNotification({
          type: 'LOW_STOCK',
          title: 'Low stock alert',
          body: `${product.name} — ${remaining} unit(s) remaining at ${location?.name || 'this hub'}`,
          icon: 'inventory_2',
          href: '/inventory',
        }),
      ];
    });

    set({
      salesOrders: [newSale, ...state.salesOrders],
      devices: updatedDevices,
      auditEvents: [audit, ...state.auditEvents],
      customers,
      notifications: [...lowStockAlerts, ...state.notifications],
      deviceHistories: deviceIds.reduce(
        (histories, id) =>
          prependHistory(
            histories,
            id,
            historyEntry(id, 'SOLD', 'SOLD', {
              toLocationName: location?.name,
              referenceType: 'SALE',
              referenceCode: saleNum,
              notes: `Sold to ${customerName}`,
            })
          ),
        state.deviceHistories
      ),
      cashMovements: (() => {
        const account = paymentToCashAccount(paymentMethod);
        if (!account) return state.cashMovements;
        const movement: CashMovement = {
          id: `cm-${Date.now()}`,
          direction: 'IN',
          source: 'SALE',
          account,
          amount: totalAmount,
          reference: saleNum,
          counterparty: customerName,
          locationId,
          locationName: location?.name || 'Retail Store',
          createdAt: new Date().toISOString(),
        };
        return [movement, ...state.cashMovements];
      })(),
    });

    return { sale: newSale };
  },

  processReturn: ({
    salesOrderId,
    salesOrderRef,
    customerId,
    customerName,
    deviceId,
    productId,
    productName,
    expectedImei,
    scannedImei,
    reason,
    condition,
    disposition = 'REPAIR',
    overrideReason,
  }) => {
    const state = get();
    const isImeiMismatch = expectedImei !== scannedImei;
    const rmaNum = `RMA-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    const newReturn: ReturnRecord = {
      id: `ret-${Date.now()}`,
      referenceNumber: rmaNum,
      organizationId: 'org-abutwins-01',
      salesOrderId,
      salesOrderRef,
      customerId,
      customerName,
      expectedImei,
      scannedImei,
      isImeiMismatch,
      deviceId,
      productId,
      productName,
      status: isImeiMismatch && !overrideReason ? 'REQUESTED' : 'INSPECTING',
      reason,
      inspectionCondition: condition,
      disposition,
      overrideReason,
      createdByUserId: mockCurrentUser.id,
      createdByUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Update device status to RETURNED / INSPECTION
    const updatedDevices = state.devices.map((d) => {
      if (d.id === deviceId || d.imei1 === scannedImei) {
        return {
          ...d,
          status: 'INSPECTION' as DeviceStatus,
          condition,
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    const sale = state.salesOrders.find((s) => s.id === salesOrderId);
    const refundAmount = sale?.totalAmount ?? 0;
    const needsRefundApproval =
      disposition === 'REFUND' && refundNeedsApproval(refundAmount, state.settings.refundThreshold);
    const refundApproval = needsRefundApproval
      ? makeApproval({
          type: 'LARGE_REFUND',
          subject: 'Large refund pending approval',
          description: `${rmaNum} — ₦${refundAmount.toLocaleString()} refund to ${customerName} (threshold: ₦${state.settings.refundThreshold.toLocaleString()})`,
          entityType: 'RETURN',
          entityId: newReturn.id,
          entityRef: rmaNum,
          requestedByUserName: mockCurrentUser.name,
          assignedToUserName: 'Alhaji Abubakar',
          priority: refundAmount >= state.settings.refundThreshold * 2 ? 'HIGH' : 'MEDIUM',
        })
      : null;

    set({
      returns: [newReturn, ...state.returns],
      devices: updatedDevices,
      deviceHistories: prependHistory(
        state.deviceHistories,
        deviceId,
        historyEntry(deviceId, 'RETURNED', 'INSPECTION', {
          referenceType: 'RETURN',
          referenceCode: rmaNum,
          notes: reason,
        })
      ),
      approvals: refundApproval ? [refundApproval, ...state.approvals] : state.approvals,
      notifications: refundApproval
        ? [
            makeNotification({
              type: 'APPROVAL_REQUEST',
              title: 'Large refund approval required',
              body: refundApproval.description,
              icon: 'currency_exchange',
              href: '/approvals',
            }),
            ...state.notifications,
          ]
        : state.notifications,
    });

    return newReturn;
  },

  createRepairTicket: ({ deviceId, imei1, productName, reportedProblem, technicianUserName }) => {
    const state = get();
    const ticketNum = `REP-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    const newTicket: RepairTicket = {
      id: `rep-${Date.now()}`,
      ticketNumber: ticketNum,
      organizationId: 'org-abutwins-01',
      deviceId,
      imei1,
      productName,
      status: 'LOGGED',
      reportedProblem,
      technicianUserName: technicianUserName || 'Engr. Taiwo',
      partsUsed: [],
      laborCost: 15000,
      totalCost: 15000,
      beforeCondition: 'DEFECTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Update device to REPAIRING
    const updatedDevices = state.devices.map((d) => {
      if (d.id === deviceId) {
        return {
          ...d,
          status: 'REPAIRING' as DeviceStatus,
          currentLocationId: 'loc-rep-center',
          currentLocationName: 'Abu Twins Repair Workshop',
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    set({
      repairs: [newTicket, ...state.repairs],
      devices: updatedDevices,
      deviceHistories: prependHistory(
        state.deviceHistories,
        deviceId,
        historyEntry(deviceId, 'REPAIR', 'REPAIRING', {
          referenceType: 'REPAIR',
          referenceCode: ticketNum,
          notes: reportedProblem,
        })
      ),
    });

    return newTicket;
  },

  completeRepairQC: (ticketId, passed, notes) => {
    const state = get();
    let affectedDeviceId: string | undefined;

    const updatedRepairs = state.repairs.map((r) => {
      if (r.id === ticketId) {
        affectedDeviceId = r.deviceId;
        return {
          ...r,
          status: (passed ? 'COMPLETED_PASSED' : 'COMPLETED_FAILED') as any,
          qcPassed: passed,
          qcNotes: notes,
          qcCheckedByUserId: mockCurrentUser.id,
          qcCheckedByUserName: mockCurrentUser.name,
          updatedAt: new Date().toISOString(),
        };
      }
      return r;
    });

    const updatedDevices = state.devices.map((d) => {
      if (d.id === affectedDeviceId) {
        return {
          ...d,
          status: (passed ? 'AVAILABLE' : 'DAMAGED') as DeviceStatus,
          condition: (passed ? 'REFURBISHED' : 'DEFECTIVE') as DeviceCondition,
          updatedAt: new Date().toISOString(),
        };
      }
      return d;
    });

    set({
      repairs: updatedRepairs,
      devices: updatedDevices,
      deviceHistories: affectedDeviceId
        ? prependHistory(
            state.deviceHistories,
            affectedDeviceId,
            historyEntry(affectedDeviceId, 'REPAIRED', passed ? 'AVAILABLE' : 'DAMAGED', {
              referenceType: 'REPAIR',
              notes: notes || (passed ? 'QC passed' : 'QC failed'),
            })
          )
        : state.deviceHistories,
      notifications: [
        makeNotification({
          type: 'REPAIR_COMPLETE',
          title: passed ? 'Repair QC passed' : 'Repair QC failed',
          body: passed
            ? 'Device restocked as refurbished and available for sale.'
            : 'Device marked damaged. Rework required before restock.',
          icon: passed ? 'check_circle' : 'error',
          href: '/repairs',
        }),
        ...state.notifications,
      ],
    });
  },

  advanceRepairStatus: (ticketId, diagnosisNotes) => {
    const next: Record<string, RepairTicket['status']> = {
      LOGGED: 'DIAGNOSING',
      DIAGNOSING: 'IN_PROGRESS',
      WAITING_FOR_PARTS: 'IN_PROGRESS',
      IN_PROGRESS: 'QUALITY_CHECK',
    };
    set((state) => ({
      repairs: state.repairs.map((r) => {
        if (r.id !== ticketId) return r;
        const status = next[r.status] || r.status;
        return {
          ...r,
          status,
          diagnosisNotes: diagnosisNotes || r.diagnosisNotes,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  },

  collectRepair: (ticketId) => {
    set((state) => ({
      repairs: state.repairs.map((r) =>
        r.id === ticketId
          ? { ...r, status: 'COLLECTED' as const, updatedAt: new Date().toISOString() }
          : r
      ),
    }));
  },

  addCustomer: ({ name, phone, email, address }) => {
    const customer: Customer = {
      id: `cust-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      name,
      phone,
      email: email || undefined,
      address: address || undefined,
      totalPurchases: 0,
      outstanding: 0,
      creditLimit: 500000,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ customers: [customer, ...state.customers] }));
    return customer;
  },

  recordCustomerPayment: (customerId, amount) => {
    set((state) => {
      const account = paymentToCashAccount('TRANSFER') || 'BANK';
      const movement: CashMovement = {
        id: `cm-${Date.now()}`,
        direction: 'IN',
        source: 'CUSTOMER_PAYMENT',
        account,
        amount,
        reference: `PAY-${Date.now()}`,
        counterparty: state.customers.find((c) => c.id === customerId)?.name || 'Customer',
        locationId: state.currentLocationId,
        locationName: state.locations.find((l) => l.id === state.currentLocationId)?.name || 'Store',
        createdAt: new Date().toISOString(),
      };
      return {
        customers: state.customers.map((c) =>
          c.id === customerId
            ? { ...c, outstanding: Math.max(0, (c.outstanding || 0) - amount) }
            : c
        ),
        cashMovements: [movement, ...state.cashMovements],
        notifications: [
          {
            id: `ntf-${Date.now()}`,
            type: 'SYSTEM' as NotificationType,
            title: 'Customer payment recorded',
            body: `₦${amount.toLocaleString()} applied to customer ledger`,
            icon: 'payments',
            href: '/customers',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...state.notifications,
        ],
      };
    });
  },

  addSupplier: ({ name, contactPerson, email, phone, address }) => {
    const supplier: Supplier = {
      id: `sup-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      name,
      contactPerson,
      email,
      phone,
      address,
      totalOrders: 0,
      totalValue: 0,
      outstanding: 0,
      status: 'ACTIVE',
    };
    set((state) => ({ suppliers: [supplier, ...state.suppliers] }));
    return supplier;
  },

  addLocation: ({ name, code, type, city, state, address, managerName }) => {
    const location: Location = {
      id: newId('loc'),
      organizationId: 'org-abutwins-01',
      name,
      code,
      type,
      city,
      state: state || city,
      address,
      managerName,
      isVirtual: type === 'VIRTUAL',
      createdAt: new Date().toISOString(),
    };
    set((s) => ({ locations: [...s.locations.filter((l) => !l.isVirtual), location, ...s.locations.filter((l) => l.isVirtual)] }));
    return location;
  },

  createPurchaseOrder: ({ supplierId, destinationLocationId, productId, quantity, unitPrice, notes }) => {
    const state = get();
    const supplier = state.suppliers.find((s) => s.id === supplierId);
    const location = state.locations.find((l) => l.id === destinationLocationId);
    const product = state.products.find((p) => p.id === productId);
    if (!supplier || !location || !product || quantity <= 0) {
      return { error: 'Supplier, destination, product, and quantity are required.' };
    }
    const order: PurchaseOrder = {
      id: newId('po'),
      referenceNumber: `PO-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      supplierId: supplier.id,
      supplierName: supplier.name,
      destinationLocationId: location.id,
      destinationLocationName: location.name,
      status: 'DRAFT',
      items: [
        {
          productId: product.id,
          productName: product.name,
          expectedQuantity: quantity,
          receivedQuantity: 0,
          unitPrice,
        },
      ],
      totalExpectedUnits: quantity,
      totalReceivedUnits: 0,
      totalAmount: quantity * unitPrice,
      currency: 'NGN',
      notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set({
      purchaseOrders: [order, ...state.purchaseOrders],
      suppliers: state.suppliers.map((s) =>
        s.id === supplier.id
          ? { ...s, totalOrders: (s.totalOrders || 0) + 1, totalValue: (s.totalValue || 0) + order.totalAmount, outstanding: (s.outstanding || 0) + order.totalAmount }
          : s
      ),
    });
    return { order };
  },

  approvePurchaseOrder: (purchaseOrderId) => {
    set((state) => ({
      purchaseOrders: state.purchaseOrders.map((po) =>
        po.id === purchaseOrderId && po.status === 'DRAFT'
          ? { ...po, status: 'APPROVED' as PurchaseOrderStatus, updatedAt: new Date().toISOString() }
          : po
      ),
    }));
  },

  receivePurchaseOrder: ({ purchaseOrderId, productId, imeis, condition }) => {
    const state = get();
    const po = state.purchaseOrders.find((p) => p.id === purchaseOrderId);
    if (!po) return { success: false, addedCount: 0, duplicates: [], error: 'Purchase order not found.' };
    if (po.status !== 'APPROVED' && po.status !== 'PARTIALLY_RECEIVED' && po.status !== 'ORDERED') {
      return { success: false, addedCount: 0, duplicates: [], error: 'PO must be approved before goods receipt.' };
    }
    const product = state.products.find((p) => p.id === productId);
    if (!product) return { success: false, addedCount: 0, duplicates: [], error: 'Product not found.' };

    const result = get().receiveDevices({
      productId,
      imeis,
      condition,
      costPrice: po.items.find((i) => i.productId === productId)?.unitPrice || product.defaultCostPrice,
      sellingPrice: product.defaultSellingPrice,
      locationId: po.destinationLocationId,
    });

    const next = get();
    const added = result.addedCount;
    const purchaseOrders = next.purchaseOrders.map((p) => {
      if (p.id !== purchaseOrderId) return p;
      const items = p.items.map((item) =>
        item.productId === productId ? { ...item, receivedQuantity: item.receivedQuantity + added } : item
      );
      const totalReceivedUnits = items.reduce((sum, item) => sum + item.receivedQuantity, 0);
      const status: PurchaseOrderStatus =
        totalReceivedUnits >= p.totalExpectedUnits ? 'RECEIVED' : 'PARTIALLY_RECEIVED';
      return { ...p, items, totalReceivedUnits, status, updatedAt: new Date().toISOString() };
    });

    const receipt: GoodsReceipt = {
      id: newId('grn'),
      referenceNumber: `GRN-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      purchaseOrderId: po.id,
      purchaseOrderRef: po.referenceNumber,
      locationId: po.destinationLocationId,
      locationName: po.destinationLocationName,
      scannedDevices: imeis
        .filter((imei) => !result.duplicates.includes(imei))
        .map((imei) => ({
          productId,
          imei1: imei,
          condition,
          status: 'AVAILABLE' as const,
        })),
      totalUnitsReceived: added,
      receivedByUserId: mockCurrentUser.id,
      receivedByUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
    };

    set({
      purchaseOrders,
      goodsReceipts: [receipt, ...next.goodsReceipts],
    });

    return { ...result, error: result.addedCount === 0 ? 'No new IMEIs were received (duplicates or empty).' : undefined };
  },

  submitStockCount: ({ locationId, scannedImeis, adjustmentReason }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === locationId);
    const expected = state.devices.filter(
      (d) =>
        d.currentLocationId === locationId &&
        d.status !== 'SOLD' &&
        d.status !== 'WRITTEN_OFF' &&
        d.status !== 'DISPOSED'
    );
    const expectedImeis = expected.map((d) => d.imei1);
    const missingImeis = expectedImeis.filter((imei) => !scannedImeis.includes(imei));
    const unexpectedImeis = scannedImeis.filter((imei) => !expectedImeis.includes(imei));
    const count: InventoryCount = {
      id: newId('cnt'),
      referenceNumber: `CNT-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      locationId,
      locationName: location?.name || 'Location',
      status: missingImeis.length === 0 && unexpectedImeis.length === 0 ? 'COMPLETED' : 'IN_PROGRESS',
      frozenAt: new Date().toISOString(),
      expectedUnits: expectedImeis.length,
      scannedUnits: scannedImeis.length,
      varianceUnits: scannedImeis.length - expectedImeis.length,
      scannedImeis,
      missingImeis,
      unexpectedImeis,
      createdByUserId: mockCurrentUser.id,
      createdByUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const needsApproval = missingImeis.length > 0 || unexpectedImeis.length > 0;
    const approval = needsApproval
      ? makeApproval({
          type: 'STOCK_ADJUSTMENT',
          subject: `Cycle count variance — ${location?.name}`,
          description: `${missingImeis.length} missing, ${unexpectedImeis.length} unexpected. ${adjustmentReason}`,
          entityType: 'COUNT',
          entityId: count.id,
          entityRef: count.referenceNumber,
          requestedByUserName: mockCurrentUser.name,
          assignedToUserName: 'Auditor',
          priority: missingImeis.length >= 3 ? 'CRITICAL' : 'HIGH',
        })
      : null;

    set({
      inventoryCounts: [count, ...state.inventoryCounts],
      approvals: approval ? [approval, ...state.approvals] : state.approvals,
      notifications: approval
        ? [
            makeNotification({
              type: 'APPROVAL_REQUEST',
              title: 'Stock adjustment requires approval',
              body: approval.description,
              icon: 'inventory_2',
              href: '/approvals',
            }),
            ...state.notifications,
          ]
        : state.notifications,
    });

    return count;
  },

  logPriceOverride: ({ productName, imei, salePrice, costPrice, requestedByUserName }) => {
    const approval = makeApproval({
      type: 'SELL_BELOW_MIN',
      subject: 'Sale below minimum price',
      description: `${productName} (IMEI ${imei}) sold at ₦${salePrice.toLocaleString()} (cost floor: ₦${costPrice.toLocaleString()}). Supervisor passcode authorized on POS.`,
      entityType: 'SALE',
      entityRef: imei,
      requestedByUserName,
      assignedToUserName: 'Branch Manager',
      priority: 'HIGH',
    });
    approval.status = 'APPROVED';
    approval.respondedAt = new Date().toISOString();
    approval.responseNotes = 'Authorized on POS with supervisor passcode.';
    set((state) => ({
      approvals: [approval, ...state.approvals],
      auditEvents: [
        {
          eventId: newId('aud'),
          organizationId: 'org-abutwins-01',
          actorUserId: mockCurrentUser.id,
          actorUserName: requestedByUserName,
          actorRole: mockCurrentUser.role,
          action: 'SELL_BELOW_MIN_OVERRIDE',
          entityType: 'SALE',
          entityId: imei,
          after: { productName, salePrice, costPrice },
          reason: 'Supervisor passcode override at POS',
          correlationId: `req-${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
        ...state.auditEvents,
      ],
    }));
  },

  completeSwap: ({
    customerName,
    customerPhone,
    locationId,
    tradeIn,
    outgoingDeviceId,
    sellingPrice,
    processingFee,
    amountPaid,
    paymentMethod,
    isPriceOverridden,
    handledByUserName,
  }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === locationId);
    const outgoing = state.devices.find((d) => d.id === outgoingDeviceId);
    if (!outgoing || !location) {
      return { error: 'Outgoing device or location not found.' };
    }

    if (!isValidLuhn(normalizeImei(tradeIn.imei1))) {
      return { error: `IMEI ${tradeIn.imei1} failed Luhn checksum validation.` };
    }

    const duplicate = state.devices.some((d) => d.imei1 === tradeIn.imei1 || d.imei2 === tradeIn.imei1);
    if (duplicate) {
      return { error: `IMEI ${tradeIn.imei1} is already registered in the device ledger.` };
    }

    if (outgoing.status !== 'AVAILABLE' && outgoing.status !== 'AT_STORE') {
      return { error: `Device ${outgoing.imei1} is ${outgoing.status} and cannot be swapped out.` };
    }

    if (outgoing.currentLocationId !== locationId) {
      return { error: `Outgoing device is at ${outgoing.currentLocationName}, not this hub.` };
    }

    const incomingId = `dev-swp-${Date.now()}`;
    const incomingDevice: Device = {
      id: incomingId,
      organizationId: 'org-abutwins-01',
      productId: outgoing.productId,
      productName: `${tradeIn.brandName} ${tradeIn.modelName}`,
      productSku: 'TRADE-IN',
      brandName: tradeIn.brandName,
      imei1: tradeIn.imei1,
      imei2: tradeIn.imei2,
      serialNumber: tradeIn.serialNumber,
      status: 'AVAILABLE',
      condition: tradeIn.condition,
      currentLocationId: location.id,
      currentLocationName: location.name,
      ownershipType: 'OWNED',
      costPrice: tradeIn.valuationAmount,
      sellingPrice: tradeIn.valuationAmount,
      notes: tradeIn.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const topUpDue = Math.max(0, sellingPrice - tradeIn.valuationAmount + processingFee);
    const paid = amountPaid || topUpDue;
    const swapNum = `SWP-2026-${Math.floor(100000 + Math.random() * 900000)}`;

    const swap: SwapDeal = {
      id: `swp-${Date.now()}`,
      referenceNumber: swapNum,
      organizationId: 'org-abutwins-01',
      customerId: `cust-${Date.now()}`,
      customerName,
      customerPhone,
      locationId,
      locationName: location.name,
      status: 'COMPLETED',
      tradeIn: { ...tradeIn, createdDeviceId: incomingId },
      outgoing: {
        deviceId: outgoing.id,
        productId: outgoing.productId,
        productName: outgoing.productName,
        imei1: outgoing.imei1,
        sellingPrice,
        costPrice: outgoing.costPrice,
        isPriceOverridden,
      },
      outgoingDevicePrice: sellingPrice,
      tradeInValuation: tradeIn.valuationAmount,
      processingFee,
      topUpAmountDue: topUpDue,
      amountPaid: paid,
      balanceDue: Math.max(0, topUpDue - paid),
      paymentMethod,
      handledByUserId: mockCurrentUser.id,
      handledByUserName: handledByUserName || mockCurrentUser.name,
      createdAt: new Date().toISOString(),
    };

    const updatedDevices = [
      incomingDevice,
      ...state.devices.map((d) =>
        d.id === outgoing.id
          ? {
              ...d,
              status: 'SOLD' as DeviceStatus,
              ownershipType: 'CUSTOMER' as const,
              customerName,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    ];

    const audit: AuditEvent = {
      eventId: `aud-${Date.now()}`,
      organizationId: 'org-abutwins-01',
      actorUserId: mockCurrentUser.id,
      actorUserName: handledByUserName || mockCurrentUser.name,
      actorRole: mockCurrentUser.role,
      action: 'SWAP_DEAL_COMPLETED',
      entityType: 'SALE',
      entityId: swap.id,
      after: {
        swapRef: swapNum,
        outgoingImei: outgoing.imei1,
        tradeInImei: tradeIn.imei1,
        valuation: tradeIn.valuationAmount,
        topUpPaid: paid,
      },
      reason: `Trade-in swap: ${tradeIn.brandName} ${tradeIn.modelName} for ${outgoing.productName}`,
      correlationId: `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    const notify: AppNotification = {
      id: `ntf-${Date.now()}`,
      type: 'SWAP_COMPLETE',
      title: 'Swap deal completed',
      body: `${swapNum} · ${customerName} · top-up ₦${topUpDue.toLocaleString()}`,
      icon: 'currency_exchange',
      href: '/swaps',
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    set({
      swaps: [swap, ...state.swaps],
      devices: updatedDevices,
      auditEvents: [audit, ...state.auditEvents],
      notifications: [notify, ...state.notifications],
      deviceHistories: prependHistory(
        prependHistory(
          state.deviceHistories,
          outgoing.id,
          historyEntry(outgoing.id, 'SOLD', 'SOLD', {
            referenceType: 'SALE',
            referenceCode: swapNum,
            notes: 'Outgoing swap device',
          })
        ),
        incomingId,
        historyEntry(incomingId, 'RECEIVED', 'AVAILABLE', {
          toLocationName: location.name,
          referenceType: 'RECEIPT',
          referenceCode: swapNum,
          notes: 'Trade-in intake',
        })
      ),
      cashMovements: (() => {
        const account = paymentToCashAccount(paymentMethod);
        if (!account || paid <= 0) return state.cashMovements;
        const movement: CashMovement = {
          id: `cm-${Date.now()}`,
          direction: 'IN',
          source: 'SWAP',
          account,
          amount: paid,
          reference: swapNum,
          counterparty: customerName,
          locationId,
          locationName: location.name,
          createdAt: new Date().toISOString(),
          notes: 'Swap cash top-up',
        };
        return [movement, ...state.cashMovements];
      })(),
    });

    return { swap };
  },

  recordExpense: ({
    title,
    category,
    amount,
    locationId,
    beneficiaryName,
    paymentMethod,
    receiptNumber,
    description,
    effectiveDate,
    recordedByUserName,
  }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === locationId);
    const threshold = state.settings.expenseThreshold;
    const needsApproval = expenseNeedsApproval(amount, threshold);
    const expense: ExpenseRecord = {
      id: `exp-${Date.now()}`,
      voucherNumber: `EXP-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      locationId,
      locationName: location?.name || 'Store',
      category,
      title,
      description,
      amount,
      currency: 'NGN',
      paymentMethod,
      beneficiaryName,
      receiptNumber,
      recordedByUserId: mockCurrentUser.id,
      recordedByUserName: recordedByUserName || mockCurrentUser.name,
      status: needsApproval ? 'PENDING' : 'APPROVED',
      createdAt: new Date().toISOString(),
      effectiveDate,
    };

    let approvals = state.approvals;
    let notifications = state.notifications;

    if (needsApproval) {
      const approval: ApprovalRequest = {
        id: `apr-${Date.now()}`,
        referenceNumber: `APR-${Date.now()}`,
        organizationId: 'org-abutwins-01',
        type: 'EXPENSE_THRESHOLD',
        status: 'PENDING',
        priority: amount >= 500000 ? 'HIGH' : 'MEDIUM',
        entityType: 'EXPENSE',
        entityId: expense.id,
        entityRef: expense.voucherNumber,
        subject: 'Above-threshold expense',
        description: `${title} — ₦${amount.toLocaleString()} (threshold: ₦${threshold.toLocaleString()})`,
        requestedByUserName: recordedByUserName || mockCurrentUser.name,
        assignedToUserName: 'Accountant',
        requestedAt: new Date().toISOString(),
      };
      approvals = [approval, ...approvals];
      notifications = [
        {
          id: `ntf-${Date.now()}`,
          type: 'APPROVAL_REQUEST',
          title: 'Expense approval required',
          body: approval.description,
          icon: 'approval',
          href: '/approvals',
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...notifications,
      ];
    }

    let cashMovements = state.cashMovements;
    if (!needsApproval) {
      const account = paymentToCashAccount(paymentMethod) || 'BANK';
      cashMovements = [
        {
          id: `cm-${Date.now()}`,
          direction: 'OUT',
          source: 'EXPENSE',
          account,
          amount,
          reference: expense.voucherNumber,
          counterparty: beneficiaryName,
          locationId,
          locationName: location?.name || 'Store',
          createdAt: new Date().toISOString(),
        },
        ...cashMovements,
      ];
    }

    set({ expenses: [expense, ...state.expenses], approvals, notifications, cashMovements });
    return expense;
  },

  respondToApproval: (id, status, notes) => {
    if (status === 'APPROVED') {
      const snapshot = get();
      const pending = snapshot.approvals.find((a) => a.id === id);
      if (pending?.type === 'TRANSFER' && pending.entityId) {
        const transfer = snapshot.transfers.find((t) => t.id === pending.entityId);
        const blocked = transfer?.deviceIds
          .map((deviceId) => {
            const device = snapshot.devices.find((d) => d.id === deviceId);
            const error = transferableDeviceError(device, transfer.fromLocationId);
            return error ? `${error} (${device?.imei1 || deviceId})` : null;
          })
          .find(Boolean);
        if (blocked) {
          return { error: blocked };
        }
      }
    }
    writeBypass = true;
    try {
    set((state) => {
      const target = state.approvals.find((a) => a.id === id);
      const approvals = state.approvals.map((a) =>
        a.id === id
          ? {
              ...a,
              status,
              responseNotes: notes,
              respondedAt: new Date().toISOString(),
            }
          : a
      );

      const expenses = state.expenses.map((e) => {
        if (target?.entityId && e.id === target.entityId && target.entityType === 'EXPENSE') {
          return { ...e, status: status === 'APPROVED' ? ('APPROVED' as const) : ('REJECTED' as const) };
        }
        return e;
      });

      let cashMovements = state.cashMovements;
      if (status === 'APPROVED' && target?.entityType === 'EXPENSE' && target.entityId) {
        const exp = expenses.find((e) => e.id === target.entityId);
        if (exp && !cashMovements.some((m) => m.reference === exp.voucherNumber)) {
          const account = paymentToCashAccount(exp.paymentMethod) || 'BANK';
          cashMovements = [
            {
              id: `cm-${Date.now()}`,
              direction: 'OUT',
              source: 'EXPENSE',
              account,
              amount: exp.amount,
              reference: exp.voucherNumber,
              counterparty: exp.beneficiaryName,
              locationId: exp.locationId,
              locationName: exp.locationName,
              createdAt: new Date().toISOString(),
            },
            ...cashMovements,
          ];
        }
      }

      let transfers = state.transfers;
      let devices = state.devices;
      if (target?.type === 'TRANSFER' && target.entityId) {
        const transfer = state.transfers.find((t) => t.id === target.entityId);
        if (transfer) {
          if (status === 'APPROVED') {
            const fromLoc = state.locations.find((l) => l.id === transfer.fromLocationId);
            const toLoc = state.locations.find((l) => l.id === transfer.toLocationId);
            transfers = state.transfers.map((t) =>
              t.id === transfer.id
                ? {
                    ...t,
                    status: 'IN_TRANSIT' as const,
                    dispatchedByUserId: mockCurrentUser.id,
                    dispatchedByUserName: mockCurrentUser.name,
                    dispatchedAt: new Date().toISOString(),
                  }
                : t
            );
            devices = state.devices.map((d) =>
              transfer.deviceIds.includes(d.id)
                ? {
                    ...d,
                    status: 'IN_TRANSIT' as DeviceStatus,
                    currentLocationId: 'loc-transit',
                    currentLocationName: `In-Transit (${fromLoc?.code} → ${toLoc?.code})`,
                    updatedAt: new Date().toISOString(),
                  }
                : d
            );
          } else {
            transfers = state.transfers.map((t) =>
              t.id === transfer.id ? { ...t, status: 'CANCELLED' as const } : t
            );
          }
        }
      }

      let inventoryCounts = state.inventoryCounts;
      if (target?.type === 'STOCK_ADJUSTMENT' && target.entityId) {
        const count = state.inventoryCounts.find((c) => c.id === target.entityId);
        if (count) {
          inventoryCounts = state.inventoryCounts.map((c) =>
            c.id === count.id
              ? {
                  ...c,
                  status: status === 'APPROVED' ? ('APPROVED' as const) : ('CANCELLED' as const),
                  approvedByUserId: mockCurrentUser.id,
                  approvedByUserName: mockCurrentUser.name,
                  updatedAt: new Date().toISOString(),
                }
              : c
          );
          if (status === 'APPROVED') {
            devices = devices.map((d) =>
              count.missingImeis.includes(d.imei1)
                ? {
                    ...d,
                    status: 'WRITTEN_OFF' as DeviceStatus,
                    notes: `Written off after cycle count ${count.referenceNumber}`,
                    updatedAt: new Date().toISOString(),
                  }
                : d
            );
          }
        }
      }

      let deviceHistories = state.deviceHistories;
      if (target?.type === 'TRANSFER' && target.entityId && status === 'APPROVED') {
        const transfer = state.transfers.find((t) => t.id === target.entityId);
        transfer?.deviceIds.forEach((id) => {
          deviceHistories = prependHistory(
            deviceHistories,
            id,
            historyEntry(id, 'TRANSFERRED', 'IN_TRANSIT', {
              referenceType: 'TRANSFER',
              referenceCode: transfer.referenceNumber,
            })
          );
        });
      }
      if (target?.type === 'STOCK_ADJUSTMENT' && status === 'APPROVED' && target.entityId) {
        const count = state.inventoryCounts.find((c) => c.id === target.entityId);
        count?.missingImeis.forEach((imei) => {
          const device = devices.find((d) => d.imei1 === imei);
          if (!device) return;
          deviceHistories = prependHistory(
            deviceHistories,
            device.id,
            historyEntry(device.id, 'WRITTEN_OFF', 'WRITTEN_OFF', {
              referenceType: 'COUNT',
              referenceCode: count.referenceNumber,
            })
          );
        });
      }

      const notify = makeNotification({
        type: 'APPROVAL_REQUEST',
        title: `Request ${status.toLowerCase()}`,
        body: `${target?.referenceNumber || id} — ${target?.subject || 'Approval'}`,
        icon: status === 'APPROVED' ? 'check_circle' : 'cancel',
        href: '/approvals',
      });

      return {
        approvals,
        expenses,
        cashMovements,
        transfers,
        devices,
        inventoryCounts,
        deviceHistories,
        notifications: [notify, ...state.notifications],
      };
    });
    } finally {
      writeBypass = false;
    }
    return {};
  },

  createPurchaseReturn: ({
    supplierId,
    supplierName,
    deviceId,
    returnReason,
    resolutionType,
    notes,
    purchaseOrderId,
    purchaseOrderRef,
  }) => {
    const state = get();
    const device = state.devices.find((d) => d.id === deviceId);
    if (!device) {
      throw new Error('Device not found');
    }
    const record: PurchaseReturn = {
      id: newId('pr'),
      referenceNumber: `PR-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      supplierId,
      supplierName,
      purchaseOrderId,
      purchaseOrderRef,
      locationId: device.currentLocationId,
      locationName: device.currentLocationName,
      status: 'DISPATCHED',
      items: [
        {
          deviceId: device.id,
          productId: device.productId,
          productName: device.productName,
          imei1: device.imei1,
          unitCost: device.costPrice,
          returnReason,
          notes,
        },
      ],
      totalUnits: 1,
      totalCostAmount: device.costPrice,
      expectedCreditOrRefund: device.costPrice,
      resolutionType,
      notes,
      dispatchedByUserId: mockCurrentUser.id,
      dispatchedByUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set({
      purchaseReturns: [record, ...state.purchaseReturns],
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, status: 'SUPPLIER_RETURN' as DeviceStatus, updatedAt: new Date().toISOString() } : d
      ),
      suppliers: state.suppliers.map((s) =>
        s.id === supplierId || s.name === supplierName
          ? { ...s, outstanding: Math.max(0, (s.outstanding || 0) - device.costPrice) }
          : s
      ),
      deviceHistories: prependHistory(
        state.deviceHistories,
        deviceId,
        historyEntry(deviceId, 'SUPPLIER_RETURN', 'SUPPLIER_RETURN', {
          referenceType: 'ADJUSTMENT',
          referenceCode: record.referenceNumber,
          notes: returnReason,
        })
      ),
    });
    return record;
  },

  settlePurchaseReturn: (id) => {
    set((state) => {
      const target = state.purchaseReturns.find((pr) => pr.id === id);
      if (!target || target.status === 'CREDIT_ISSUED' || target.status === 'REFUNDED') return {};
      const nextStatus = target.resolutionType === 'REFUND' ? 'REFUNDED' : 'CREDIT_ISSUED';
      return {
        purchaseReturns: state.purchaseReturns.map((pr) =>
          pr.id === id ? { ...pr, status: nextStatus, updatedAt: new Date().toISOString() } : pr
        ),
      };
    });
  },

  closeTill: ({ counted, notes }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === state.currentLocationId);
    if (!location) {
      return { error: 'Active hub is not set.' };
    }
    const businessDate = businessDateLagos();
    if (state.dayCloses.some((c) => c.locationId === location.id && c.businessDate === businessDate)) {
      return { error: `Till for ${location.name} is already closed for ${businessDate}.` };
    }
    const expectedBal = tillExpected(state.cashMovements, location.id);
    const expected: TillCount = {
      CASH: expectedBal.CASH,
      BANK: expectedBal.BANK,
      POS: expectedBal.POS,
      PETTY_CASH: expectedBal.PETTY_CASH,
    };
    const expectedTotal = expected.CASH + expected.BANK + expected.POS + expected.PETTY_CASH;
    const countedTotal = counted.CASH + counted.BANK + counted.POS + counted.PETTY_CASH;
    const variance = countedTotal - expectedTotal;
    const record: DayClose = {
      id: newId('dc'),
      locationId: location.id,
      locationName: location.name,
      businessDate,
      expected,
      counted,
      variance,
      status: Math.abs(variance) < 1 ? 'CLOSED' : 'VARIANCE_PENDING',
      notes,
      closedByUserName: mockCurrentUser.name,
      createdAt: new Date().toISOString(),
    };
    const approvals =
      Math.abs(variance) >= 1
        ? [
            makeApproval({
              type: 'CASH_VARIANCE',
              subject: `Till variance ${location.name} ${businessDate}`,
              description: `Counted ${countedTotal} vs expected ${expectedTotal} (variance ${variance}). ${notes || ''}`.trim(),
              entityType: 'ADJUSTMENT',
              entityId: record.id,
              entityRef: record.id,
              requestedByUserName: mockCurrentUser.name,
              assignedToUserName: 'Alhaji Abubakar',
              priority: Math.abs(variance) >= 50000 ? 'HIGH' : 'MEDIUM',
            }),
            ...state.approvals,
          ]
        : state.approvals;
    const notify = makeNotification({
      type: Math.abs(variance) >= 1 ? 'APPROVAL_REQUEST' : 'SYSTEM',
      title: Math.abs(variance) >= 1 ? 'Till variance pending approval' : 'Till closed',
      body: `${location.name} · ${businessDate} · variance ₦${Math.round(variance).toLocaleString()}`,
      icon: 'account_balance_wallet',
      href: '/accounting',
    });
    set({
      dayCloses: [record, ...state.dayCloses],
      approvals,
      notifications: [notify, ...state.notifications],
    });
    return { close: record };
  },

  scanOverdueDebts: () => {
    const state = get();
    const alerts = state.settings.debtOverdueNotif
      ? state.customers.filter((c) => (c.outstanding || 0) > 0)
      : [];
    const existing = new Set(
      state.notifications.filter((n) => n.type === 'OVERDUE_DEBT').map((n) => n.href)
    );
    const fresh = alerts
      .filter((c) => !existing.has(`/customers?id=${c.id}`))
      .map((c) =>
        makeNotification({
          type: 'OVERDUE_DEBT',
          title: `Overdue: ${c.name}`,
          body: `Outstanding ₦${Math.round(c.outstanding || 0).toLocaleString()} · ${c.phone}`,
          icon: 'credit_card_off',
          href: `/customers?id=${c.id}`,
        })
      );
    if (!fresh.length) return;
    set({ notifications: [...fresh, ...state.notifications] });
  },

  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  },

  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  },

  updateWhatsappConfig: (patch) => {
    set((state) => ({ whatsapp: { ...state.whatsapp, ...patch } }));
  },
    };
    },
    {
      name: 'ateop-ops-v1',
      storage: createJSONStorage(() => dexieStateStorage),
      skipHydration: true,
      version: 3,
      migrate: (persisted) => {
        const saved = (persisted || {}) as Record<string, unknown>;
        return capOpsSlice({
          ...saved,
          devices: Array.isArray(saved.devices) ? saved.devices : [],
          salesOrders: Array.isArray(saved.salesOrders) ? saved.salesOrders : [],
          dayCloses: Array.isArray(saved.dayCloses) ? saved.dayCloses : [],
        });
      },
      partialize: (state) => ({
        currentLocationId: state.currentLocationId,
        locations: state.locations,
        products: state.products,
        devices: state.devices,
        transfers: state.transfers,
        salesOrders: state.salesOrders,
        returns: state.returns,
        repairs: state.repairs,
        auditEvents: state.auditEvents,
        deviceHistories: state.deviceHistories,
        swaps: state.swaps,
        expenses: state.expenses,
        customers: state.customers,
        suppliers: state.suppliers,
        approvals: state.approvals,
        notifications: state.notifications,
        cashMovements: state.cashMovements,
        whatsapp: state.whatsapp,
        purchaseOrders: state.purchaseOrders,
        goodsReceipts: state.goodsReceipts,
        inventoryCounts: state.inventoryCounts,
        purchaseReturns: state.purchaseReturns,
        dayCloses: state.dayCloses,
        settings: state.settings,
      }),
      merge: (persisted, current) => {
        const saved = (persisted || {}) as Partial<AppState>;
        return capOpsSlice({
          ...current,
          ...saved,
          dayCloses: saved.dayCloses || current.dayCloses || [],
          settings: { ...DEFAULT_PLATFORM_SETTINGS, ...(saved.settings || {}) },
        }) as AppState;
      },
    }
  )
);
