import Dexie, { type Table } from 'dexie';
import type { Device, Product, Location, OfflineOperation, SyncConflictDetails } from '@abutwins/types';

export interface LocalSyncConflict {
  id?: number;
  operationId: string;
  conflictType: string;
  serverState: any;
  clientPayload: any;
  detectedAt: string;
  resolutionStatus: 'PENDING_REVIEW' | 'ACCEPTED_SERVER' | 'OVERRIDDEN_CLIENT' | 'CANCELLED';
  notes?: string;
}

export class AbuTwinsOfflineDB extends Dexie {
  devices!: Table<Device, string>;
  products!: Table<Product, string>;
  locations!: Table<Location, string>;
  offlineQueue!: Table<OfflineOperation, string>;
  syncConflicts!: Table<LocalSyncConflict, number>;
  appState!: Table<{ id: string; value: string }, string>;
  localBackups!: Table<{ id: string; createdAt: string; payload: string }, string>;

  constructor() {
    super('AbuTwins_Operations_DB');
    this.version(1).stores({
      devices: 'id, imei1, imei2, serialNumber, productId, status, currentLocationId',
      products: 'id, sku, barcode, brandId, categoryId',
      locations: 'id, code, type',
      offlineQueue: 'operationId, syncStatus, createdAtClient, sequenceNumber, operationType',
      syncConflicts: '++id, operationId, conflictType, resolutionStatus, detectedAt',
    });
    this.version(2).stores({
      devices: 'id, imei1, imei2, serialNumber, productId, status, currentLocationId',
      products: 'id, sku, barcode, brandId, categoryId',
      locations: 'id, code, type',
      offlineQueue: 'operationId, syncStatus, createdAtClient, sequenceNumber, operationType',
      syncConflicts: '++id, operationId, conflictType, resolutionStatus, detectedAt',
      appState: 'id',
    });
    this.version(3).stores({
      devices: 'id, imei1, imei2, serialNumber, productId, status, currentLocationId',
      products: 'id, sku, barcode, brandId, categoryId',
      locations: 'id, code, type',
      offlineQueue: 'operationId, syncStatus, createdAtClient, sequenceNumber, operationType',
      syncConflicts: '++id, operationId, conflictType, resolutionStatus, detectedAt',
      appState: 'id',
      localBackups: 'id, createdAt',
    });
  }
}

export const offlineDb = new AbuTwinsOfflineDB();
