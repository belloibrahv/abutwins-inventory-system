import type {
  CashMovement,
  Customer,
  ExpenseRecord,
  JournalEntry,
  SalesOrder,
  Supplier,
  SwapDeal,
} from '@abutwins/types';
import { paymentToCashAccount } from './whatsapp';

export function cashBalances(movements: CashMovement[]) {
  const balances = { CASH: 0, BANK: 0, POS: 0, PETTY_CASH: 0 };
  for (const m of movements) {
    const signed = m.direction === 'IN' ? m.amount : -m.amount;
    balances[m.account] += signed;
  }
  const total = balances.CASH + balances.BANK + balances.POS + balances.PETTY_CASH;
  return { ...balances, total };
}

export function runningCashbook(movements: CashMovement[]) {
  const chronological = [...movements].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  let running = 0;
  return chronological.map((m) => {
    running += m.direction === 'IN' ? m.amount : -m.amount;
    return { ...m, runningBalance: running };
  }).reverse();
}

export function buildJournals(params: {
  sales: SalesOrder[];
  expenses: ExpenseRecord[];
  swaps: SwapDeal[];
  cashMovements: CashMovement[];
}): JournalEntry[] {
  const entries: JournalEntry[] = [];

  for (const sale of params.sales) {
    const cashAccount = paymentToCashAccount(sale.paymentMethod);
    const debitAccount = cashAccount
      ? cashAccount === 'POS'
        ? 'POS Clearing'
        : cashAccount === 'BANK'
        ? 'Bank'
        : 'Cash on Hand'
      : 'Accounts Receivable';
    entries.push({
      id: `jnl-sale-${sale.id}`,
      date: sale.createdAt,
      description: `POS sale to ${sale.customerName}`,
      reference: sale.referenceNumber,
      lines: [
        { account: debitAccount, debit: sale.totalAmount, credit: 0 },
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
      lines: [
        { account: 'Inventory — Trade-in', debit: swap.tradeInValuation, credit: 0 },
        { account: 'Bank / Cash', debit: swap.amountPaid, credit: 0 },
        { account: 'Inventory — Outgoing', debit: 0, credit: swap.outgoing.costPrice },
        { account: 'Sales Revenue', debit: 0, credit: Math.max(0, swap.outgoingDevicePrice - swap.outgoing.costPrice + swap.processingFee) },
        { account: 'Swap Clearing', debit: 0, credit: Math.max(0, swap.tradeInValuation + swap.amountPaid - swap.outgoing.costPrice - Math.max(0, swap.outgoingDevicePrice - swap.outgoing.costPrice + swap.processingFee)) },
      ].filter((l) => l.debit > 0 || l.credit > 0),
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
