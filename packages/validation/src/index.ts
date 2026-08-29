import { z } from 'zod';

/**
 * Validates an IMEI string using the standard Luhn checksum algorithm.
 * Standard IMEI is 15 digits (14 digits + 1 check digit) or 14-digit TAC/SNR.
 * Some dual SIM / IMEISV include 16 digits.
 */
export function isValidLuhn(input: string): boolean {
  const digitsOnly = input.replace(/\D/g, '');
  if (digitsOnly.length !== 15 && digitsOnly.length !== 14 && digitsOnly.length !== 16) {
    return false;
  }

  // If 15-digit, run standard Luhn test
  if (digitsOnly.length === 15) {
    let sum = 0;
    for (let i = 0; i < 15; i++) {
      let digit = parseInt(digitsOnly.charAt(i), 10);
      if (i % 2 === 1) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      sum += digit;
    }
    return sum % 10 === 0;
  }

  // 14 or 16 digit formats with valid digits
  return /^\d{14,16}$/.test(digitsOnly);
}

/**
 * Normalizes IMEI by trimming whitespace and dashes.
 */
export function normalizeImei(imei: string): string {
  return imei.replace(/[\s\-_]/g, '').trim();
}

/**
 * Pull a Luhn-valid IMEI out of scanner/QR payloads (labels, GS1, "IMEI:…").
 */
export function extractImeiFromScan(raw: string): string | null {
  const compact = normalizeImei(raw);
  if (isValidLuhn(compact)) return compact.replace(/\D/g, '');
  const digits = compact.replace(/\D/g, '');
  for (const len of [15, 14, 16]) {
    for (let i = 0; i <= digits.length - len; i++) {
      const slice = digits.slice(i, i + len);
      if (isValidLuhn(slice)) return slice;
    }
  }
  return null;
}

// ----------------------------------------------------
// Zod Schemas
// ----------------------------------------------------

export const ImeiSchema = z.string()
  .min(14, 'IMEI must be at least 14 digits')
  .max(16, 'IMEI must not exceed 16 digits')
  .transform(normalizeImei)
  .refine(isValidLuhn, {
    message: 'Invalid IMEI checksum or format (Luhn validation failed)',
  });

export const OptionalImeiSchema = z.string().optional().transform(val => val ? normalizeImei(val) : undefined);

export const DeviceCreateSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  imei1: ImeiSchema,
  imei2: OptionalImeiSchema,
  serialNumber: z.string().optional(),
  barcode: z.string().optional(),
  condition: z.enum([
    'NEW',
    'OPEN_BOX',
    'USED_EXCELLENT',
    'USED_GOOD',
    'USED_FAIR',
    'REFURBISHED',
    'DAMAGED',
    'DEFECTIVE',
    'SCRAP',
  ]).default('NEW'),
  locationId: z.string().min(1, 'Initial location is required'),
  costPrice: z.number().nonnegative().default(0),
  sellingPrice: z.number().nonnegative().default(0),
  warrantyMonths: z.number().int().nonnegative().optional().default(12),
  notes: z.string().optional(),
});

export const QuickReceiveScanSchema = z.object({
  purchaseOrderId: z.string().optional(),
  productId: z.string().min(1, 'Product selection is required'),
  locationId: z.string().min(1, 'Receiving location is required'),
  imeis: z.array(z.string().min(14)).min(1, 'At least one IMEI is required'),
  condition: z.enum([
    'NEW',
    'OPEN_BOX',
    'USED_EXCELLENT',
    'USED_GOOD',
    'USED_FAIR',
    'REFURBISHED',
    'DAMAGED',
    'DEFECTIVE',
    'SCRAP',
  ]).default('NEW'),
  costPrice: z.number().nonnegative().default(0),
  sellingPrice: z.number().nonnegative().default(0),
});

export const TransferCreateSchema = z.object({
  fromLocationId: z.string().min(1, 'Source location is required'),
  toLocationId: z.string().min(1, 'Destination location is required'),
  deviceIds: z.array(z.string()).min(1, 'At least one device must be selected'),
  notes: z.string().optional(),
}).refine(data => data.fromLocationId !== data.toLocationId, {
  message: 'Source and destination locations cannot be the same',
  path: ['toLocationId'],
});

export const SalesOrderCreateSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  locationId: z.string().min(1, 'Store location is required'),
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'CREDIT']),
  items: z.array(z.object({
    productId: z.string(),
    deviceId: z.string(),
    price: z.number().positive(),
  })).min(1, 'At least one device item is required'),
  notes: z.string().optional(),
});

export const ReturnCreateSchema = z.object({
  salesOrderId: z.string().min(1, 'Original sales order is required'),
  deviceId: z.string().min(1, 'Device is required'),
  scannedImei: z.string().min(14, 'Scanned IMEI is required'),
  reason: z.string().min(3, 'Reason for return is required'),
  reportedCondition: z.enum([
    'NEW',
    'OPEN_BOX',
    'USED_EXCELLENT',
    'USED_GOOD',
    'USED_FAIR',
    'REFURBISHED',
    'DAMAGED',
    'DEFECTIVE',
    'SCRAP',
  ]),
});

export const ReturnOverrideSchema = z.object({
  returnId: z.string(),
  overrideReason: z.string().min(5, 'A clear reason is required to override return fraud protection'),
});

export const RepairTicketCreateSchema = z.object({
  deviceId: z.string().min(1, 'Device is required'),
  reportedProblem: z.string().min(5, 'Problem description is required'),
  diagnosisNotes: z.string().optional(),
  technicianUserId: z.string().optional(),
  estimatedLaborCost: z.number().nonnegative().default(0),
});

export const OfflineSyncBatchSchema = z.object({
  clientDeviceId: z.string().min(1),
  operations: z.array(z.object({
    operationId: z.string().min(1),
    operationType: z.string(),
    payload: z.any(),
    createdAtClient: z.string(),
    sequenceNumber: z.number(),
  })),
});

export const SwapDealSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  customerName: z.string().min(1, 'Customer name is required'),
  customerPhone: z.string().min(1, 'Customer phone is required'),
  locationId: z.string().min(1, 'Location is required'),
  
  // Incoming Trade-In
  tradeInBrand: z.string().min(1, 'Trade-in phone brand is required'),
  tradeInModel: z.string().min(1, 'Trade-in phone model is required'),
  tradeInImei1: ImeiSchema,
  tradeInImei2: OptionalImeiSchema,
  tradeInCondition: z.enum([
    'NEW',
    'OPEN_BOX',
    'USED_EXCELLENT',
    'USED_GOOD',
    'USED_FAIR',
    'REFURBISHED',
    'DAMAGED',
    'DEFECTIVE',
    'SCRAP',
  ]),
  tradeInValuation: z.number().nonnegative('Trade-in valuation cannot be negative'),
  
  // Outgoing Store Phone
  outgoingDeviceId: z.string().min(1, 'Target device is required'),
  outgoingDevicePrice: z.number().positive('Selling price must be greater than zero'),
  costPrice: z.number().nonnegative().default(0),
  
  // Overrides & Authorization
  isPriceOverridden: z.boolean().default(false),
  managerOverridePasscode: z.string().optional(),
  
  processingFee: z.number().nonnegative().default(0),
  amountPaid: z.number().nonnegative().default(0),
  paymentMethod: z.enum(['CASH', 'TRANSFER', 'CARD', 'SPLIT', 'CREDIT']).default('TRANSFER'),
  notes: z.string().optional(),
}).refine(data => {
  // Price Floor Protection: If selling price is lower than cost price, manager override must be provided
  if (data.outgoingDevicePrice < data.costPrice && !data.isPriceOverridden) {
    return false;
  }
  return true;
}, {
  message: 'Selling price cannot be lower than cost price without manager override',
  path: ['outgoingDevicePrice'],
});

export const CreateExpenseSchema = z.object({
  locationId: z.string().min(1, 'Location is required'),
  category: z.enum([
    'RENT',
    'POWER_AND_FUEL',
    'LOGISTICS_AND_SHIPPING',
    'SALARIES_AND_ALLOWANCES',
    'WORKSHOP_TOOLS_AND_PARTS',
    'MARKETING_AND_ADS',
    'SECURITY',
    'OFFICE_SUPPLIES',
    'TAXES_AND_LEVIES',
    'MISCELLANEOUS',
  ]),
  title: z.string().min(3, 'Expense title is required'),
  description: z.string().optional(),
  amount: z.number().positive('Expense amount must be greater than zero'),
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'PETTY_CASH', 'CARD']).default('BANK_TRANSFER'),
  beneficiaryName: z.string().min(2, 'Beneficiary / Vendor name is required'),
  receiptNumber: z.string().optional(),
  effectiveDate: z.string().optional(), // Date of expense if back-logged
  reasonForBackdating: z.string().optional(),
});

export const PurchaseReturnSchema = z.object({
  supplierId: z.string().min(1, 'Supplier is required'),
  locationId: z.string().min(1, 'Location is required'),
  purchaseOrderId: z.string().optional(),
  items: z.array(z.object({
    deviceId: z.string().min(1),
    productId: z.string().min(1),
    imei1: z.string().min(14),
    unitCost: z.number().nonnegative(),
    returnReason: z.enum([
      'DEFECTIVE_ON_ARRIVAL',
      'WRONG_SPEC',
      'DAMAGED_IN_TRANSIT',
      'SUPPLIER_RECALL',
      'EXCESS_STOCK',
    ]),
    notes: z.string().optional(),
  })).min(1, 'At least one item must be returned'),
  resolutionType: z.enum(['REFUND', 'CREDIT_NOTE', 'REPLACEMENT']).default('CREDIT_NOTE'),
  notes: z.string().optional(),
});

export const StockReconciliationSchema = z.object({
  locationId: z.string().min(1, 'Location is required'),
  scannedImeis: z.array(z.string().min(14)).min(0),
  adjustmentReason: z.string().min(5, 'A valid reason is required for physical inventory reconciliation'),
  notes: z.string().optional(),
});

