/**
 * Abu Twins Inventory & Operations Platform - Domain Types
 */

// ==========================================
// 1. Identity, Roles & Permissions
// ==========================================
export type RoleName =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'INVENTORY_MANAGER'
  | 'WAREHOUSE_MANAGER'
  | 'STORE_MANAGER'
  | 'SALES_MANAGER'
  | 'SALES_STAFF'
  | 'PURCHASING_MANAGER'
  | 'PURCHASING_STAFF'
  | 'REPAIR_MANAGER'
  | 'TECHNICIAN'
  | 'ACCOUNTANT'
  | 'AUDITOR'
  | 'VIEWER';

export type PermissionKey =
  | 'products.view'
  | 'products.create'
  | 'products.update'
  | 'products.archive'
  | 'devices.view'
  | 'devices.create'
  | 'devices.update'
  | 'devices.override'
  | 'inventory.view'
  | 'inventory.adjust'
  | 'inventory.count'
  | 'inventory.approve_adjustment'
  | 'transfers.create'
  | 'transfers.dispatch'
  | 'transfers.receive'
  | 'transfers.cancel'
  | 'sales.create'
  | 'sales.confirm'
  | 'sales.cancel'
  | 'returns.create'
  | 'returns.receive'
  | 'returns.inspect'
  | 'returns.approve'
  | 'returns.override'
  | 'repairs.create'
  | 'repairs.assign'
  | 'repairs.complete'
  | 'repairs.approve'
  | 'reports.view'
  | 'reports.export'
  | 'reports.financial'
  | 'expenses.view'
  | 'expenses.create'
  | 'expenses.approve'
  | 'swaps.create'
  | 'swaps.view'
  | 'reconciliation.manage'
  | 'users.manage'
  | 'roles.manage'
  | 'audit.view'
  | 'sync.resolve_conflict';

export interface User {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: RoleName;
  permissions: PermissionKey[];
  assignedLocationIds?: string[];
  isActive: boolean;
  mfaEnabled: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  primaryCurrency: string; // e.g. 'NGN'
  timeZone: string;        // e.g. 'Africa/Lagos'
  createdAt: string;
}

export type LocationType =
  | 'WAREHOUSE'
  | 'STORE'
  | 'REPAIR_CENTER'
  | 'RETURNS_CENTER'
  | 'TRANSIT_HUB'
  | 'OFFICE'
  | 'VIRTUAL';

export interface Location {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  type: LocationType;
  address?: string;
  city: string;
  state: string;
  managerName?: string;
  isVirtual: boolean;
  createdAt: string;
}

// ==========================================
// 2. Product Catalog
// ==========================================
export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId?: string;
}

export interface Product {
  id: string;
  organizationId: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  name: string; // e.g. "iPhone 15 Pro"
  slug: string;
  sku: string;
  barcode?: string;
  description?: string;
  isSerialized: boolean;
  specs?: Record<string, string>; // e.g. { storage: "256GB", color: "Natural Titanium", ram: "8GB" }
  defaultCostPrice: number;
  defaultSellingPrice: number;
  lowStockThreshold: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 3. Serialized Device Model
// ==========================================
export type DeviceStatus =
  | 'EXPECTED'
  | 'RECEIVING'
  | 'AVAILABLE'
  | 'RESERVED'
  | 'TRANSFER_PENDING'
  | 'IN_TRANSIT'
  | 'AT_STORE'
  | 'SOLD'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'INSPECTION'
  | 'REPAIR_PENDING'
  | 'REPAIRING'
  | 'QUALITY_CHECK'
  | 'RESTOCK_PENDING'
  | 'REFURBISHED'
  | 'DAMAGED'
  | 'QUARANTINED'
  | 'WARRANTY'
  | 'SUPPLIER_RETURN'
  | 'WRITTEN_OFF'
  | 'LOST'
  | 'STOLEN'
  | 'DISPOSED';

export type DeviceCondition =
  | 'NEW'
  | 'OPEN_BOX'
  | 'USED_EXCELLENT'
  | 'USED_GOOD'
  | 'USED_FAIR'
  | 'REFURBISHED'
  | 'DAMAGED'
  | 'DEFECTIVE'
  | 'SCRAP';

export type OwnershipType =
  | 'OWNED'
  | 'CUSTOMER'
  | 'SUPPLIER'
  | 'CONSIGNMENT'
  | 'THIRD_PARTY';

export interface Device {
  id: string;
  organizationId: string;
  productId: string;
  productName: string;
  productSku: string;
  brandName: string;
  
  imei1: string;
  imei2?: string;
  serialNumber?: string;
  barcode?: string;
  
  status: DeviceStatus;
  condition: DeviceCondition;
  currentLocationId: string;
  currentLocationName: string;
  
  ownershipType: OwnershipType;
  
  purchaseOrderId?: string;
  goodsReceiptId?: string;
  saleOrderId?: string;
  customerId?: string;
  customerName?: string;
  
  warrantyStart?: string;
  warrantyEnd?: string;
  costPrice: number;
  sellingPrice: number;
  
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeviceHistoryEntry {
  id: string;
  deviceId: string;
  organizationId: string;
  eventType: string; // e.g. "RECEIVED", "TRANSFERRED", "SOLD", "RETURNED", "INSPECTED", "REPAIRED"
  fromStatus?: DeviceStatus;
  toStatus: DeviceStatus;
  fromLocationId?: string;
  fromLocationName?: string;
  toLocationId?: string;
  toLocationName?: string;
  referenceType?: 'PURCHASE_ORDER' | 'RECEIPT' | 'TRANSFER' | 'SALE' | 'RETURN' | 'REPAIR' | 'ADJUSTMENT' | 'COUNT';
  referenceId?: string;
  referenceCode?: string;
  actorUserId: string;
  actorUserName: string;
  reason?: string;
  notes?: string;
  timestamp: string;
}

// ==========================================
// 4. Inventory Ledger & Balances
// ==========================================
export type StockMovementType =
  | 'RECEIPT'
  | 'SALE'
  | 'RETURN'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT'
  | 'DAMAGE'
  | 'LOSS'
  | 'FOUND'
  | 'WRITE_OFF'
  | 'REPAIR_OUT'
  | 'REPAIR_IN'
  | 'SUPPLIER_RETURN';

export interface StockMovement {
  id: string;
  organizationId: string;
  movementType: StockMovementType;
  productId: string;
  productName: string;
  deviceId?: string;
  imei1?: string;
  fromLocationId?: string;
  fromLocationName?: string;
  toLocationId?: string;
  toLocationName?: string;
  quantity: number; // positive integer
  unitCost: number;
  referenceType: string;
  referenceId: string;
  referenceCode: string;
  actorUserId: string;
  actorUserName: string;
  reason?: string;
  createdAt: string;
}

export interface InventoryBalance {
  id: string;
  organizationId: string;
  productId: string;
  productName: string;
  productSku: string;
  locationId: string;
  locationName: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  updatedAt: string;
}

// ==========================================
// 5. Purchasing & Goods Receipts
// ==========================================
export type PurchaseOrderStatus = 'DRAFT' | 'APPROVED' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';

export interface Supplier {
  id: string;
  organizationId: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  totalOrders?: number;
  totalValue?: number;
  outstanding?: number;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface PurchaseOrder {
  id: string;
  referenceNumber: string; // e.g. PO-2026-000001
  organizationId: string;
  supplierId: string;
  supplierName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  totalExpectedUnits: number;
  totalReceivedUnits: number;
  totalAmount: number;
  currency: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  expectedQuantity: number;
  receivedQuantity: number;
  unitPrice: number;
  expectedImeis?: string[];
}

export interface GoodsReceipt {
  id: string;
  referenceNumber: string; // e.g. GRN-2026-000001
  organizationId: string;
  purchaseOrderId: string;
  purchaseOrderRef: string;
  locationId: string;
  locationName: string;
  scannedDevices: ScannedDeviceReceipt[];
  totalUnitsReceived: number;
  receivedByUserId: string;
  receivedByUserName: string;
  notes?: string;
  createdAt: string;
}

export interface ScannedDeviceReceipt {
  productId: string;
  imei1: string;
  imei2?: string;
  serialNumber?: string;
  condition: DeviceCondition;
  status: DeviceStatus;
}

// ==========================================
// 6. Transfers (Inter-Warehouse / Store)
// ==========================================
export type TransferStatus = 'DRAFT' | 'DISPATCHED' | 'IN_TRANSIT' | 'RECEIVED' | 'PARTIALLY_RECEIVED' | 'CANCELLED' | 'DISCREPANCY';

export interface Transfer {
  id: string;
  referenceNumber: string; // e.g. TRF-2026-000001
  organizationId: string;
  fromLocationId: string;
  fromLocationName: string;
  toLocationId: string;
  toLocationName: string;
  status: TransferStatus;
  deviceIds: string[];
  devices: Array<{
    deviceId: string;
    imei1: string;
    productName: string;
    isReceivedAtDestination?: boolean;
    discrepancyReason?: string;
  }>;
  totalExpectedUnits: number;
  totalReceivedUnits: number;
  hasDiscrepancy: boolean;
  discrepancyNotes?: string;
  dispatchedByUserId?: string;
  dispatchedByUserName?: string;
  dispatchedAt?: string;
  receivedByUserId?: string;
  receivedByUserName?: string;
  receivedAt?: string;
  createdAt: string;
}

// ==========================================
// 7. Sales & Customers
// ==========================================
export type SalesOrderStatus = 'DRAFT' | 'CONFIRMED' | 'PAID' | 'DISPATCHED' | 'CANCELLED' | 'REFUNDED';

export interface Customer {
  id: string;
  organizationId: string;
  name: string;
  email?: string;
  phone: string;
  address?: string;
  createdAt: string;
  totalPurchases?: number;
  outstanding?: number;
  creditLimit?: number;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface SalesOrder {
  id: string;
  referenceNumber: string; // e.g. SO-2026-000001
  organizationId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  locationId: string;
  locationName: string;
  status: SalesOrderStatus;
  items: Array<{
    productId: string;
    productName: string;
    deviceId: string;
    imei1: string;
    price: number;
  }>;
  totalAmount: number;
  currency: string;
  paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT';
  salesStaffUserId: string;
  salesStaffUserName: string;
  createdAt: string;
}

// ==========================================
// 8. Returns & RMA Fraud Protection
// ==========================================
export type ReturnStatus = 'REQUESTED' | 'RECEIVED' | 'INSPECTING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'OVERRIDDEN';

export type ReturnDispositionType =
  | 'RESTOCK'
  | 'REPAIR'
  | 'REFURBISH'
  | 'REPLACE'
  | 'REFUND'
  | 'SUPPLIER_RETURN'
  | 'QUARANTINE'
  | 'WRITE_OFF';

export interface ReturnRecord {
  id: string;
  referenceNumber: string; // e.g. RMA-2026-000001
  organizationId: string;
  salesOrderId: string;
  salesOrderRef: string;
  customerId: string;
  customerName: string;
  
  expectedImei: string;
  scannedImei: string;
  isImeiMismatch: boolean; // Flagged if scanned != expected
  
  deviceId: string;
  productId: string;
  productName: string;
  status: ReturnStatus;
  
  reason: string;
  inspectionCondition?: DeviceCondition;
  inspectionNotes?: string;
  disposition?: ReturnDispositionType;
  
  overrideReason?: string;
  overrideByUserId?: string;
  overrideByUserName?: string;
  
  createdByUserId: string;
  createdByUserName: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 9. Repairs & QC Workflow
// ==========================================
export type RepairStatus =
  | 'LOGGED'
  | 'DIAGNOSING'
  | 'WAITING_FOR_PARTS'
  | 'IN_PROGRESS'
  | 'QUALITY_CHECK'
  | 'COMPLETED_PASSED'
  | 'COMPLETED_FAILED'
  | 'COLLECTED'
  | 'CANCELLED';

export interface RepairTicket {
  id: string;
  ticketNumber: string; // e.g. REP-2026-000001
  organizationId: string;
  deviceId: string;
  imei1: string;
  productName: string;
  customerId?: string;
  customerName?: string;
  returnRecordId?: string;
  
  status: RepairStatus;
  reportedProblem: string;
  diagnosisNotes?: string;
  technicianUserId?: string;
  technicianUserName?: string;
  
  partsUsed: Array<{
    partName: string;
    quantity: number;
    cost: number;
  }>;
  laborCost: number;
  totalCost: number;
  
  beforeCondition: DeviceCondition;
  afterCondition?: DeviceCondition;
  qcPassed?: boolean;
  qcNotes?: string;
  qcCheckedByUserId?: string;
  qcCheckedByUserName?: string;
  
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 10. Physical Inventory Count & Variance
// ==========================================
export type InventoryCountStatus = 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'APPROVED' | 'CANCELLED';

export interface InventoryCount {
  id: string;
  referenceNumber: string; // e.g. CNT-2026-000001
  organizationId: string;
  locationId: string;
  locationName: string;
  status: InventoryCountStatus;
  
  frozenAt: string;
  expectedUnits: number;
  scannedUnits: number;
  varianceUnits: number; // scanned - expected
  
  scannedImeis: string[];
  missingImeis: string[];
  unexpectedImeis: string[];
  
  createdByUserId: string;
  createdByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 11. Offline Operations & Sync Engine
// ==========================================
export type SyncStatus =
  | 'LOCAL_ONLY'
  | 'PENDING'
  | 'SYNCING'
  | 'SYNCED'
  | 'FAILED'
  | 'CONFLICT'
  | 'REQUIRES_REVIEW';

export type OfflineOperationType =
  | 'OFFLINE_RECEIVE_DEVICE'
  | 'OFFLINE_TRANSFER_DISPATCH'
  | 'OFFLINE_TRANSFER_RECEIVE'
  | 'OFFLINE_STOCK_COUNT_SCAN'
  | 'OFFLINE_RETURN_RECEIVE'
  | 'OFFLINE_STATUS_CHANGE';

export interface OfflineOperation<T = any> {
  operationId: string; // e.g. "OFF-LAG-20260825-000184"
  clientDeviceId: string;
  organizationId: string;
  locationId: string;
  userId: string;
  userName: string;
  operationType: OfflineOperationType;
  payload: T;
  createdAtClient: string;
  sequenceNumber: number;
  syncStatus: SyncStatus;
  syncAttempts: number;
  lastErrorMessage?: string;
  conflictDetails?: SyncConflictDetails;
}

export interface SyncConflictDetails {
  conflictType:
    | 'DUPLICATE_IMEI'
    | 'DEVICE_ALREADY_SOLD'
    | 'DEVICE_ALREADY_TRANSFERRED'
    | 'LOCATION_MISMATCH'
    | 'INVALID_STATUS_TRANSITION'
    | 'STALE_INVENTORY';
  serverState: any;
  clientPayload: any;
  detectedAt: string;
  resolutionStatus: 'PENDING_REVIEW' | 'ACCEPTED_SERVER' | 'OVERRIDDEN_CLIENT' | 'CANCELLED';
  resolvedByUserId?: string;
  resolutionNotes?: string;
}

// ==========================================
// 12. Audit Trail
// ==========================================
export interface AuditEvent {
  eventId: string;
  organizationId: string;
  actorUserId: string;
  actorUserName: string;
  actorRole: RoleName;
  actorDeviceId?: string;
  action: string; // e.g. "DEVICE_RECEIVED", "DEVICE_SOLD", "IMEI_OVERRIDE", "RETURN_MISMATCH_OVERRIDE"
  entityType: 'DEVICE' | 'PRODUCT' | 'INVENTORY' | 'TRANSFER' | 'SALE' | 'RETURN' | 'REPAIR' | 'COUNT' | 'USER';
  entityId: string;
  before?: any;
  after?: any;
  reason?: string;
  ip?: string;
  userAgent?: string;
  correlationId: string;
  timestamp: string;
}

// ==========================================
// 13. Real-Time WebSocket Events
// ==========================================
export type WsEventType =
  | 'inventory.updated'
  | 'device.updated'
  | 'device.transferred'
  | 'device.sold'
  | 'device.returned'
  | 'return.created'
  | 'repair.updated'
  | 'transfer.dispatched'
  | 'transfer.received'
  | 'inventory.count.completed'
  | 'sync.completed'
  | 'sync.conflict'
  | 'notification.alert';

export interface WsMessage<T = any> {
  event: WsEventType;
  payload: T;
  timestamp: string;
  organizationId: string;
  locationId?: string;
}

// ==========================================
// 14. Standard API Response Structure
// ==========================================
export interface ApiResponse<T> {
  data: T;
  meta?: {
    requestId: string;
    timestamp: string;
  };
}

export interface ApiCollectionResponse<T> {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    requestId: string;
  };
}

// ==========================================
// 15. Swap Deals & Trade-In
// ==========================================
export type SwapStatus = 'COMPLETED' | 'PENDING_APPROVAL' | 'CANCELLED';

export interface SwapTradeInItem {
  brandName: string;
  modelName: string;
  imei1: string;
  imei2?: string;
  serialNumber?: string;
  storage?: string;
  color?: string;
  condition: DeviceCondition;
  valuationAmount: number;
  batteryHealth?: number;
  notes?: string;
  createdDeviceId?: string;
}

export interface SwapOutgoingItem {
  deviceId: string;
  productId: string;
  productName: string;
  imei1: string;
  sellingPrice: number;
  costPrice: number;
  isPriceOverridden?: boolean;
}

export interface SwapDeal {
  id: string;
  referenceNumber: string; // e.g. SWP-2026-000001
  organizationId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  locationId: string;
  locationName: string;
  status: SwapStatus;
  
  // Trade-In (Incoming) Device
  tradeIn: SwapTradeInItem;
  
  // Outgoing Store Device
  outgoing: SwapOutgoingItem;
  
  // Financial Math
  outgoingDevicePrice: number;
  tradeInValuation: number;
  processingFee: number;
  topUpAmountDue: number; // outgoingDevicePrice - tradeInValuation + processingFee
  amountPaid: number;
  balanceDue: number;
  
  paymentMethod: 'CASH' | 'TRANSFER' | 'CARD' | 'SPLIT' | 'CREDIT';
  handledByUserId: string;
  handledByUserName: string;
  approvedByUserId?: string;
  
  notes?: string;
  createdAt: string;
  effectiveDate?: string;
}

// ==========================================
// 16. Financial Expenses & Ledger
// ==========================================
export type ExpenseCategory =
  | 'RENT'
  | 'POWER_AND_FUEL'
  | 'LOGISTICS_AND_SHIPPING'
  | 'SALARIES_AND_ALLOWANCES'
  | 'WORKSHOP_TOOLS_AND_PARTS'
  | 'MARKETING_AND_ADS'
  | 'SECURITY'
  | 'OFFICE_SUPPLIES'
  | 'TAXES_AND_LEVIES'
  | 'MISCELLANEOUS';

export interface ExpenseRecord {
  id: string;
  voucherNumber: string; // e.g. EXP-2026-000001
  organizationId: string;
  locationId: string;
  locationName: string;
  category: ExpenseCategory;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'PETTY_CASH' | 'CARD';
  beneficiaryName: string;
  receiptNumber?: string;
  receiptUrl?: string;
  recordedByUserId: string;
  recordedByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  createdAt: string;
  effectiveDate: string;
}

// ==========================================
// 17. Purchase Returns (Supplier RMA)
// ==========================================
export type PurchaseReturnStatus = 'DRAFT' | 'DISPATCHED' | 'ACCEPTED_BY_SUPPLIER' | 'REJECTED' | 'CREDIT_ISSUED' | 'REFUNDED';

export interface PurchaseReturnItem {
  deviceId: string;
  productId: string;
  productName: string;
  imei1: string;
  unitCost: number;
  returnReason: 'DEFECTIVE_ON_ARRIVAL' | 'WRONG_SPEC' | 'DAMAGED_IN_TRANSIT' | 'SUPPLIER_RECALL' | 'EXCESS_STOCK';
  notes?: string;
}

export interface PurchaseReturn {
  id: string;
  referenceNumber: string; // e.g. PR-2026-000001
  organizationId: string;
  supplierId: string;
  supplierName: string;
  purchaseOrderId?: string;
  purchaseOrderRef?: string;
  locationId: string;
  locationName: string;
  status: PurchaseReturnStatus;
  items: PurchaseReturnItem[];
  totalUnits: number;
  totalCostAmount: number;
  expectedCreditOrRefund: number;
  resolutionType?: 'REFUND' | 'CREDIT_NOTE' | 'REPLACEMENT';
  notes?: string;
  dispatchedByUserId: string;
  dispatchedByUserName: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// 18. Customer & Supplier Due Pay (Debt Ledger)
// ==========================================
export interface CustomerDueBalance {
  customerId: string;
  customerName: string;
  customerPhone: string;
  totalCreditSales: number;
  totalPaid: number;
  outstandingBalance: number;
  lastPaymentDate?: string;
  oldestUnpaidInvoiceDate?: string;
  invoices: Array<{
    salesOrderId: string;
    salesOrderRef: string;
    totalAmount: number;
    amountPaid: number;
    balanceDue: number;
    createdAt: string;
    dueDate?: string;
  }>;
}

export interface SupplierDueBalance {
  supplierId: string;
  supplierName: string;
  supplierPhone?: string;
  totalPurchases: number;
  totalPaid: number;
  outstandingPayable: number;
  pendingPOs: Array<{
    purchaseOrderId: string;
    purchaseOrderRef: string;
    totalAmount: number;
    amountPaid: number;
    balanceDue: number;
    createdAt: string;
  }>;
}

// ==========================================
// 19. All-Rounder Financial & Operations Report
// ==========================================
export type ReportPeriodType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_TIME' | 'CUSTOM';

export interface FinancialSummaryReport {
  periodType: ReportPeriodType;
  startDate: string;
  endDate: string;
  currency: string;
  
  // Sales & Down Sales
  grossSalesAmount: number;
  grossSalesUnits: number;
  returnsAndDownSalesAmount: number; // Deductions for returned devices
  returnsUnits: number;
  netSalesAmount: number; // Gross - Down Sales
  
  // Swaps
  totalSwapDealsCount: number;
  totalTradeInValuation: number;
  totalSwapCashTopUps: number;
  
  // Purchases & Inward Stock
  totalPurchasesAmount: number;
  totalPurchasedUnits: number;
  totalSupplierReturnsAmount: number;
  totalSupplierReturnsUnits: number;
  
  // Expenses & Operating Margin
  totalExpensesAmount: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  
  // Due Balances
  totalCustomerDuePay: number; // Accounts Receivable
  totalSupplierDuePay: number; // Accounts Payable
  
  // Profitability
  estimatedCostOfGoodsSold: number;
  estimatedGrossProfit: number; // Net Sales - COGS
  estimatedNetProfit: number;   // Gross Profit - Expenses
}

// ==========================================
// 20. Stock Balancing & Branch Segregation
// ==========================================
export interface BranchStockSummary {
  locationId: string;
  locationName: string;
  locationCode: string;
  totalAvailableDevices: number;
  totalReservedDevices: number;
  totalInTransitDevices: number;
  totalStockValue: number;
  products: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantityOnHand: number;
    availableImeis: string[];
  }>;
}

export interface StockReconciliationRecord {
  id: string;
  referenceNumber: string; // e.g. REC-2026-000001
  organizationId: string;
  locationId: string;
  locationName: string;
  reconciliationDate: string;
  countedByUserId: string;
  countedByUserName: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  
  totalExpectedUnits: number;
  totalPhysicalCounted: number;
  varianceUnits: number;
  
  matchedImeis: string[];
  missingImeis: string[];    // System has, shelf doesn't
  surplusImeis: string[];    // Shelf has, system doesn't
  
  adjustmentStatus: 'BALANCED' | 'PENDING_APPROVAL' | 'CANCELLED';
  adjustmentReason?: string;
  discrepancyValue: number;
  createdAt: string;
}

// ==========================================
// 21. Approval Engine
// ==========================================
export type ApprovalType =
  | 'SELL_BELOW_MIN'
  | 'STOCK_ADJUSTMENT'
  | 'EXPENSE_THRESHOLD'
  | 'LARGE_REFUND'
  | 'WRITE_OFF'
  | 'TRANSFER'
  | 'CASH_VARIANCE';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export type ApprovalPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ApprovalRequest {
  id: string;
  referenceNumber: string;
  organizationId: string;
  type: ApprovalType;
  status: ApprovalStatus;
  priority: ApprovalPriority;
  entityType: string;
  entityId?: string;
  entityRef?: string;
  subject: string;
  description: string;
  requestedByUserName: string;
  assignedToUserName?: string;
  requestedAt: string;
  respondedAt?: string;
  responseNotes?: string;
}

// ==========================================
// 22. In-app notifications
// ==========================================
export type NotificationType =
  | 'LOW_STOCK'
  | 'APPROVAL_REQUEST'
  | 'TRANSFER_REQUEST'
  | 'OVERDUE_DEBT'
  | 'REPAIR_COMPLETE'
  | 'SWAP_COMPLETE'
  | 'SYSTEM';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  icon: string;
  href?: string;
  isRead: boolean;
  createdAt: string;
}

// ==========================================
// 23. Accounting — cashbook, journals, WhatsApp
// ==========================================
export type CashDirection = 'IN' | 'OUT';
export type CashSource =
  | 'SALE'
  | 'SWAP'
  | 'EXPENSE'
  | 'CUSTOMER_PAYMENT'
  | 'SUPPLIER_PAYMENT'
  | 'PETTY_CASH';
export type CashAccount = 'CASH' | 'BANK' | 'POS' | 'PETTY_CASH';

export interface CashMovement {
  id: string;
  direction: CashDirection;
  source: CashSource;
  account: CashAccount;
  amount: number;
  reference: string;
  counterparty: string;
  locationId: string;
  locationName: string;
  createdAt: string;
  notes?: string;
}

export interface JournalLine {
  account: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  description: string;
  reference: string;
  lines: JournalLine[];
}

export type TillCount = Record<CashAccount, number>;

export interface DayClose {
  id: string;
  locationId: string;
  locationName: string;
  businessDate: string;
  expected: TillCount;
  counted: TillCount;
  variance: number;
  status: 'CLOSED' | 'VARIANCE_PENDING';
  notes?: string;
  closedByUserName: string;
  createdAt: string;
}

export interface WhatsAppConfig {
  enabled: boolean;
  businessNumber: string;
  sendReceipts: boolean;
  sendDebtReminders: boolean;
  sendRepairComplete: boolean;
}

export interface PlatformSettings {
  orgName: string;
  currency: string;
  timezone: string;
  lowStockThreshold: number;
  requireImeiValidation: boolean;
  allowNegativeStock: boolean;
  allowBelowMinPrice: boolean;
  belowMinRequiresApproval: boolean;
  defaultPaymentMethod: 'CASH' | 'POS' | 'TRANSFER' | 'CREDIT';
  expenseThreshold: number;
  refundThreshold: number;
  adjustmentRequiresApproval: boolean;
  lowStockNotif: boolean;
  approvalNotif: boolean;
  transferNotif: boolean;
  debtOverdueNotif: boolean;
  sessionTimeoutMinutes: number;
}

