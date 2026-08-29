import type { CashAccount } from '@abutwins/types';

export function paymentToCashAccount(
  method: string
): CashAccount | null {
  switch (method) {
    case 'CASH':
    case 'PETTY_CASH':
      return method === 'PETTY_CASH' ? 'PETTY_CASH' : 'CASH';
    case 'CARD':
    case 'POS':
      return 'POS';
    case 'TRANSFER':
    case 'BANK_TRANSFER':
      return 'BANK';
    default:
      return null;
  }
}

export function downloadCsv(filename: string, rows: Array<Record<string, string | number>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function digitsOnlyPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) return `234${digits.slice(1)}`;
  if (digits.startsWith('234')) return digits;
  return digits;
}

export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${digitsOnlyPhone(phone)}?text=${encodeURIComponent(text)}`;
}

export function receiptWhatsAppMessage(params: {
  type: string;
  referenceNumber: string;
  customerName?: string;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  storeName: string;
}): string {
  const lines = [
    `Abu Twins — ${params.type} receipt`,
    `Ref: ${params.referenceNumber}`,
    params.customerName ? `Customer: ${params.customerName}` : '',
    `Amount: ₦${params.totalAmount.toLocaleString()}`,
    `Paid: ₦${params.amountPaid.toLocaleString()}`,
    params.balanceDue > 0 ? `Balance due: ₦${params.balanceDue.toLocaleString()}` : 'Paid in full',
    `Store: ${params.storeName}`,
    'Thank you for trading with Abu Twins.',
  ].filter(Boolean);
  return lines.join('\n');
}

export function debtReminderMessage(params: {
  customerName: string;
  outstanding: number;
  businessNumber?: string;
}): string {
  return [
    `Dear ${params.customerName},`,
    '',
    `This is Abu Twins Softskills Investment. Your outstanding balance is ₦${params.outstanding.toLocaleString()}.`,
    'Kindly settle at your earliest convenience via transfer or at any of our stores.',
    params.businessNumber ? `Accounts: WhatsApp ${params.businessNumber}` : '',
    '',
    'Thank you.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function repairCompleteMessage(params: {
  customerName: string;
  ticketNumber: string;
  productName: string;
}): string {
  return [
    `Dear ${params.customerName},`,
    '',
    `Your ${params.productName} (ticket ${params.ticketNumber}) has passed workshop QC and is ready for collection at Abu Twins.`,
    'Please bring this message or a valid ID when you collect.',
    '',
    'Thank you for trading with Abu Twins.',
  ].join('\n');
}
