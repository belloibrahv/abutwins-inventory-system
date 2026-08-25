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
