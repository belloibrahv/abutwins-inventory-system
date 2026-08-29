import { create } from 'zustand';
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
} from '@abutwins/types';
import { paymentToCashAccount } from './whatsapp';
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
  isSearchOpen: boolean;
  searchQuery: string;

  // Actions
  setCurrentLocationId: (locationId: string) => void;
  setSearchOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;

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
  }) => Transfer;

  receiveTransfer: (transferId: string, scannedImeis: string[]) => void;

  completeSale: (params: {
    customerId: string;
    customerName: string;
    customerPhone: string;
    items: Array<{ productId: string; deviceId: string; price: number }>;
    paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT';
    locationId: string;
  }) => SalesOrder;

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

  respondToApproval: (id: string, status: Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>, notes: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateWhatsappConfig: (patch: Partial<WhatsAppConfig>) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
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
  isSearchOpen: false,
  searchQuery: '',

  setCurrentLocationId: (locationId: string) => set({ currentLocationId: locationId }),
  setSearchOpen: (open: boolean) => set({ isSearchOpen: open }),
  setSearchQuery: (query: string) => set({ searchQuery: query }),

  receiveDevices: ({ productId, imeis, condition, costPrice, sellingPrice, locationId }) => {
    const state = get();
    const product = state.products.find((p) => p.id === productId);
    const location = state.locations.find((l) => l.id === locationId);
    if (!product || !location) {
      return { success: false, addedCount: 0, duplicates: [] };
    }

    const duplicates: string[] = [];
    const validImeis: string[] = [];

    imeis.forEach((imei) => {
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
    });

    return { success: true, addedCount: newDevices.length, duplicates };
  },

  createTransfer: ({ fromLocationId, toLocationId, deviceIds, notes }) => {
    const state = get();
    const fromLoc = state.locations.find((l) => l.id === fromLocationId);
    const toLoc = state.locations.find((l) => l.id === toLocationId);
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
      status: 'IN_TRANSIT',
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
      dispatchedByUserId: mockCurrentUser.id,
      dispatchedByUserName: mockCurrentUser.name,
      dispatchedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    // Update status of dispatched devices to IN_TRANSIT
    const updatedDevices = state.devices.map((d) => {
      if (deviceIds.includes(d.id)) {
        return {
          ...d,
          status: 'IN_TRANSIT' as DeviceStatus,
          currentLocationId: 'loc-transit',
          currentLocationName: `In-Transit (${fromLoc?.code} → ${toLoc?.code})`,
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
      action: 'TRANSFER_DISPATCHED',
      entityType: 'TRANSFER',
      entityId: newTransfer.id,
      after: { transferRef: transferNum, deviceCount: deviceIds.length },
      reason: notes || 'Stock redistribution',
      correlationId: `req-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };

    set({
      transfers: [newTransfer, ...state.transfers],
      devices: updatedDevices,
      auditEvents: [audit, ...state.auditEvents],
    });

    return newTransfer;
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
    });
  },

  completeSale: ({ customerId, customerName, customerPhone, items, paymentMethod, locationId }) => {
    const state = get();
    const location = state.locations.find((l) => l.id === locationId);
    const saleNum = `SO-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const totalAmount = items.reduce((sum, item) => sum + item.price, 0);

    const deviceIds = items.map((i) => i.deviceId);

    const newSale: SalesOrder = {
      id: `so-${Date.now()}`,
      referenceNumber: saleNum,
      organizationId: 'org-abutwins-01',
      customerId,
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
          customerId,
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

    set({
      salesOrders: [newSale, ...state.salesOrders],
      devices: updatedDevices,
      auditEvents: [audit, ...state.auditEvents],
      customers: state.customers.map((c) =>
        c.id === customerId || c.phone === customerPhone
          ? {
              ...c,
              totalPurchases: (c.totalPurchases || 0) + totalAmount,
              outstanding:
                paymentMethod === 'CREDIT' ? (c.outstanding || 0) + totalAmount : c.outstanding,
            }
          : c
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

    return newSale;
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

    set({
      returns: [newReturn, ...state.returns],
      devices: updatedDevices,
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
      status: 'IN_PROGRESS',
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
    });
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
    const needsApproval = amount >= 200000;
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
        description: `${title} — ₦${amount.toLocaleString()} (threshold: ₦200,000)`,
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
        if (target?.entityId && e.id === target.entityId) {
          return { ...e, status: status === 'APPROVED' ? 'APPROVED' as const : 'REJECTED' as const };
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

      const notify: AppNotification = {
        id: `ntf-${Date.now()}`,
        type: 'APPROVAL_REQUEST',
        title: `Request ${status.toLowerCase()}`,
        body: `${target?.referenceNumber || id} — ${target?.subject || 'Approval'}`,
        icon: status === 'APPROVED' ? 'check_circle' : 'cancel',
        href: '/approvals',
        isRead: false,
        createdAt: new Date().toISOString(),
      };

      return { approvals, expenses, cashMovements, notifications: [notify, ...state.notifications] };
    });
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
}));
