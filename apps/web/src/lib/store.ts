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
  StockMovement,
} from '@abutwins/types';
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
}));
