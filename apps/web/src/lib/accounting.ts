import type {
  CashAccount,
  CashMovement,
  Customer,
  Device,
  ExpenseRecord,
  JournalEntry,
  JournalLine,
  PurchaseOrder,
  PurchaseReturn,
  ReturnRecord,
  SalesOrder,
  Supplier,
  SwapDeal,
} from '@abutwins/types';

function paymentAccount(method: string): string {
  switch (method) {
    case 'POS':
    case 'CARD':
      return 'POS Clearing';
    case 'TRANSFER':
    case 'BANK_TRANSFER':
      return 'Bank';
    case 'PETTY_CASH':
      return 'Petty Cash';
    case 'CASH':
      return 'Cash on Hand';
    default:
      return 'Accounts Receivable';
  }
}

export type ReportPeriod = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_ROUNDER';
export type TillCount = Record<CashAccount, number> & { total: number };

export function cashBalances(movements: CashMovement[]): TillCount {
  const balances = { CASH: 0, BANK: 0, POS: 0, PETTY_CASH: 0 };
  for (const m of movements) {
    const signed = m.direction === 'IN' ? m.amount : -m.amount;
    balances[m.account] += signed;
  }
  const total = balances.CASH + balances.BANK + balances.POS + balances.PETTY_CASH;
  return { ...balances, total };
}

export function tillExpected(movements: CashMovement[], locationId?: string): TillCount {
  const scoped = locationId ? movements.filter((m) => m.locationId === locationId) : movements;
  const balances = cashBalances(scoped);
  if (locationId && balances.total === 0 && movements.length > 0) {
    return cashBalances(movements);
  }
  return balances;
}

export function runningCashbook(movements: CashMovement[]) {
  const chronological = [...movements].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  let running = 0;
  return chronological
    .map((m) => {
      running += m.direction === 'IN' ? m.amount : -m.amount;
      return { ...m, runningBalance: running };
    })
    .reverse();
}

export function businessDateLagos(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function inPeriod(iso: string, period: ReportPeriod): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (period === 'ALL_ROUNDER') return true;
  const elapsed = Date.now() - t;
  const day = 86_400_000;
  if (period === 'DAILY') return elapsed < day;
  if (period === 'WEEKLY') return elapsed < 7 * day;
  return elapsed < 30 * day;
}

export function journalTotals(entry: JournalEntry) {
  const debit = entry.lines.reduce((sum, line) => sum + line.debit, 0);
  const credit = entry.lines.reduce((sum, line) => sum + line.credit, 0);
  return { debit, credit, balanced: Math.abs(debit - credit) < 0.5 };
}

export function swapJournalLines(swap: SwapDeal): JournalLine[] {
  const revenue = swap.outgoingDevicePrice + swap.processingFee;
  const cash = swap.amountPaid;
  const tradeIn = swap.tradeInValuation;
  const cost = swap.outgoing.costPrice;
  const shortfall = Math.max(0, revenue - tradeIn - cash);
  const overpay = Math.max(0, tradeIn + cash - revenue);
  return [
    { account: 'Inventory — Trade-in', debit: tradeIn, credit: 0 },
    { account: paymentAccount(swap.paymentMethod), debit: cash, credit: 0 },
    { account: 'Accounts Receivable', debit: shortfall, credit: 0 },
    { account: 'Cost of Goods Sold', debit: cost, credit: 0 },
    { account: 'Inventory — Outgoing', debit: 0, credit: cost },
    { account: 'Sales Revenue', debit: 0, credit: revenue },
    { account: 'Customer Overpayment', debit: 0, credit: overpay },
  ].filter((line) => line.debit > 0 || line.credit > 0);
}

export function buildJournals(params: {
  sales: SalesOrder[];
  expenses: ExpenseRecord[];
  swaps: SwapDeal[];
  cashMovements?: CashMovement[];
  returns?: ReturnRecord[];
  purchaseReturns?: PurchaseReturn[];
}): JournalEntry[] {
  const entries: JournalEntry[] = [];

  for (const sale of params.sales) {
    entries.push({
      id: `jnl-sale-${sale.id}`,
      date: sale.createdAt,
      description: `POS sale to ${sale.customerName}`,
      reference: sale.referenceNumber,
      lines: [
        { account: paymentAccount(sale.paymentMethod), debit: sale.totalAmount, credit: 0 },
        { account: 'Sales Revenue', debit: 0, credit: sale.totalAmount },
      ],
    });
  }

  for (const swap of params.swaps) {
    entries.push({
      id: `jnl-swap-${swap.id}`,
      date: swap.createdAt,
      description: `Swap deal ${swap.customerName}`,
      reference: swap.referenceNumber,
      lines: swapJournalLines(swap),
    });
  }

  for (const ret of params.returns || []) {
    if (['REJECTED'].includes(ret.status)) continue;
    const sale = params.sales.find((s) => s.id === ret.salesOrderId);
    const amount =
      sale?.items.find((item) => item.deviceId === ret.deviceId)?.price || sale?.totalAmount || 0;
    if (!amount) continue;
    const creditAccount = ret.disposition === 'REFUND' ? 'Cash on Hand' : 'Accounts Receivable';
    entries.push({
      id: `jnl-rma-${ret.id}`,
      date: ret.createdAt,
      description: `Customer return ${ret.customerName}`,
      reference: ret.referenceNumber,
      lines: [
        { account: 'Sales Returns', debit: amount, credit: 0 },
        { account: creditAccount, debit: 0, credit: amount },
      ],
    });
  }

  for (const pr of params.purchaseReturns || []) {
    entries.push({
      id: `jnl-pr-${pr.id}`,
      date: pr.createdAt,
      description: `Supplier return ${pr.supplierName}`,
      reference: pr.referenceNumber,
      lines: [
        { account: 'Accounts Payable', debit: pr.totalCostAmount, credit: 0 },
        { account: 'Inventory', debit: 0, credit: pr.totalCostAmount },
      ],
    });
  }

  for (const expense of params.expenses.filter((e) => e.status === 'APPROVED')) {
    const creditAccount =
      expense.paymentMethod === 'CASH' || expense.paymentMethod === 'PETTY_CASH'
        ? 'Cash on Hand'
        : 'Bank';
    entries.push({
      id: `jnl-exp-${expense.id}`,
      date: expense.createdAt,
      description: expense.title,
      reference: expense.voucherNumber,
      lines: [
        { account: `Expense — ${expense.category.replace(/_/g, ' ')}`, debit: expense.amount, credit: 0 },
        { account: creditAccount, debit: 0, credit: expense.amount },
      ],
    });
  }

  return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function livePnL(params: {
  sales: SalesOrder[];
  returns: ReturnRecord[];
  expenses: ExpenseRecord[];
  devices: Device[];
  purchaseOrders: PurchaseOrder[];
  purchaseReturns: PurchaseReturn[];
  swaps: SwapDeal[];
  customers: Customer[];
  suppliers: Supplier[];
  cashMovements: CashMovement[];
  period?: ReportPeriod;
}) {
  const period = params.period || 'ALL_ROUNDER';
  const sales = params.sales.filter((s) => inPeriod(s.createdAt, period));
  const swaps = params.swaps.filter((s) => inPeriod(s.createdAt, period));
  const returns = params.returns.filter((r) => inPeriod(r.createdAt, period) && r.status !== 'REJECTED');
  const expenses = params.expenses.filter((e) => e.status === 'APPROVED' && inPeriod(e.createdAt, period));
  const purchaseOrders = params.purchaseOrders.filter((p) => inPeriod(p.createdAt, period));
  const purchaseReturns = params.purchaseReturns.filter((p) => inPeriod(p.createdAt, period));

  const grossSales =
    sales.reduce((sum, s) => sum + s.totalAmount, 0) +
    swaps.reduce((sum, s) => sum + s.outgoingDevicePrice + s.processingFee, 0);

  const returnsAmount = returns.reduce((sum, ret) => {
    const sale = params.sales.find((s) => s.id === ret.salesOrderId);
    return sum + (sale?.items.find((item) => item.deviceId === ret.deviceId)?.price || sale?.totalAmount || 0);
  }, 0);

  const netSales = Math.max(0, grossSales - returnsAmount);

  let cogs = 0;
  for (const sale of sales) {
    for (const item of sale.items) {
      const device = params.devices.find((d) => d.id === item.deviceId);
      cogs += device?.costPrice || 0;
    }
  }
  cogs += swaps.reduce((sum, s) => sum + s.outgoing.costPrice, 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalPurchases = purchaseOrders.reduce((sum, p) => sum + p.totalAmount, 0);
  const supplierReturns = purchaseReturns.reduce((sum, p) => sum + p.totalCostAmount, 0);
  const grossProfit = netSales - cogs;
  const netProfit = grossProfit - totalExpenses;
  const stockValue = params.devices
    .filter((d) =>
      ['AVAILABLE', 'AT_STORE', 'RESERVED', 'TRANSFER_PENDING', 'IN_TRANSIT', 'REFURBISHED'].includes(d.status)
    )
    .reduce((sum, d) => sum + d.costPrice, 0);

  return {
    period,
    grossSales,
    returnsAmount,
    netSales,
    cogs,
    grossProfit,
    totalExpenses,
    netProfit,
    totalPurchases,
    supplierReturns,
    swapTopUp: swaps.reduce((sum, s) => sum + s.amountPaid, 0),
    tradeIn: swaps.reduce((sum, s) => sum + s.tradeInValuation, 0),
    customerDebt: params.customers.reduce((sum, c) => sum + (c.outstanding || 0), 0),
    supplierDebt: params.suppliers.reduce((sum, s) => sum + (s.outstanding || 0), 0),
    stockValue,
    cash: cashBalances(params.cashMovements),
  };
}

export function overdueCustomers(customers: Customer[]) {
  return customers.filter((c) => (c.outstanding || 0) > 0);
}

export function customerLedgerRows(customers: Customer[]) {
  return customers.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    billed: c.totalPurchases || 0,
    outstanding: c.outstanding || 0,
    paid: Math.max(0, (c.totalPurchases || 0) - (c.outstanding || 0)),
  }));
}

export function supplierLedgerRows(suppliers: Supplier[]) {
  return suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    phone: s.phone || '',
    billed: s.totalValue || 0,
    outstanding: s.outstanding || 0,
    paid: Math.max(0, (s.totalValue || 0) - (s.outstanding || 0)),
  }));
}
