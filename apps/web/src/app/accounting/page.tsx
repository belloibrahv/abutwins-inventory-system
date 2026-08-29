'use client';

import React, { useMemo, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';
import { buildJournals, cashBalances, customerLedgerRows, runningCashbook, supplierLedgerRows } from '@/lib/accounting';
import { downloadCsv } from '@/lib/whatsapp';

const TABS = ['CASHBOOK', 'JOURNALS', 'CUSTOMERS', 'SUPPLIERS', 'EXPENSES'] as const;

export default function AccountingPage() {
  const { cashMovements, salesOrders, expenses, swaps, customers, suppliers } = useAppStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('CASHBOOK');

  const balances = cashBalances(cashMovements);
  const book = runningCashbook(cashMovements);
  const journals = useMemo(
    () => buildJournals({ sales: salesOrders, expenses, swaps, cashMovements }),
    [salesOrders, expenses, swaps, cashMovements]
  );
  const customerRows = customerLedgerRows(customers);
  const supplierRows = supplierLedgerRows(suppliers);
  const approvedExpenses = expenses.filter((e) => e.status === 'APPROVED');

  const exportCurrent = () => {
    if (tab === 'CASHBOOK') {
      downloadCsv(
        'abutwins-cashbook.csv',
        book.map((m) => ({
          date: m.createdAt,
          direction: m.direction,
          account: m.account,
          source: m.source,
          reference: m.reference,
          counterparty: m.counterparty,
          amount: m.amount,
          running: m.runningBalance,
        }))
      );
    } else if (tab === 'JOURNALS') {
      downloadCsv(
        'abutwins-journals.csv',
        journals.flatMap((j) =>
          j.lines.map((l) => ({
            date: j.date,
            reference: j.reference,
            description: j.description,
            account: l.account,
            debit: l.debit,
            credit: l.credit,
          }))
        )
      );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-blue flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Accounting & Ledgers</h1>
            <p className="text-xs text-brand-gray-500">Cashbook, journals, customer / supplier / expense ledgers</p>
          </div>
        </div>
        <button onClick={exportCurrent} className="md-btn-primary text-xs">
          <span className="material-symbols-rounded text-sm">download</span>
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Cash on hand', value: balances.CASH },
          { label: 'Bank', value: balances.BANK },
          { label: 'POS clearing', value: balances.POS },
          { label: 'Petty cash', value: balances.PETTY_CASH },
          { label: 'Net cash position', value: balances.total },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4">
            <p className="text-[10px] font-bold uppercase text-brand-gray-400">{kpi.label}</p>
            <p className={`text-lg font-black mt-1 ${kpi.value < 0 ? 'text-rose-600' : 'text-brand-charcoal'}`}>
              {formatNaira(kpi.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              tab === t ? 'bg-brand-blue text-white border-brand-blue' : 'bg-white text-brand-gray-600 border-brand-gray-200'
            }`}
          >
            {t === 'CASHBOOK' ? 'Cashbook' : t === 'JOURNALS' ? 'Journals' : t === 'CUSTOMERS' ? 'Customer ledger' : t === 'SUPPLIERS' ? 'Supplier ledger' : 'Expense ledger'}
          </button>
        ))}
      </div>

      {tab === 'CASHBOOK' && (
        <div className="md-surface overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-brand-gray-50 border-b border-brand-gray-200 text-left text-[10px] uppercase text-brand-gray-500">
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Counterparty</th>
                <th className="px-4 py-3 text-right">In</th>
                <th className="px-4 py-3 text-right">Out</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-gray-100">
              {book.map((m) => (
                <tr key={m.id} className="hover:bg-brand-gray-50">
                  <td className="px-4 py-3 text-brand-gray-500">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono font-bold text-brand-blue">{m.reference}</td>
                  <td className="px-4 py-3">{m.account}</td>
                  <td className="px-4 py-3">{m.counterparty}</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700">{m.direction === 'IN' ? formatNaira(m.amount) : '—'}</td>
                  <td className="px-4 py-3 text-right font-mono text-rose-600">{m.direction === 'OUT' ? formatNaira(m.amount) : '—'}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{formatNaira(m.runningBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'JOURNALS' && (
        <div className="space-y-3">
          {journals.map((j) => {
            const dr = j.lines.reduce((s, l) => s + l.debit, 0);
            const cr = j.lines.reduce((s, l) => s + l.credit, 0);
            return (
              <div key={j.id} className="md-surface p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-brand-charcoal">{j.description}</p>
                    <p className="text-[11px] text-brand-gray-400 font-mono">{j.reference} · {new Date(j.date).toLocaleString()}</p>
                  </div>
                  <span className={`text-[10px] font-bold ${Math.abs(dr - cr) < 1 ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {Math.abs(dr - cr) < 1 ? 'Balanced' : 'Out of balance'}
                  </span>
                </div>
                <table className="w-full text-xs">
                  <tbody>
                    {j.lines.map((l, i) => (
                      <tr key={i} className="border-t border-brand-gray-100">
                        <td className="py-1.5">{l.account}</td>
                        <td className="py-1.5 text-right font-mono">{l.debit ? formatNaira(l.debit) : ''}</td>
                        <td className="py-1.5 text-right font-mono">{l.credit ? formatNaira(l.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'CUSTOMERS' && (
        <LedgerTable
          rows={customerRows.map((r) => ({
            name: r.name,
            meta: r.phone,
            billed: r.billed,
            paid: r.paid,
            outstanding: r.outstanding,
          }))}
        />
      )}

      {tab === 'SUPPLIERS' && (
        <LedgerTable
          rows={supplierRows.map((r) => ({
            name: r.name,
            meta: r.phone,
            billed: r.billed,
            paid: r.paid,
            outstanding: r.outstanding,
          }))}
        />
      )}

      {tab === 'EXPENSES' && (
        <div className="md-surface overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-brand-gray-50 border-b border-brand-gray-200 text-left text-[10px] uppercase text-brand-gray-500">
                <th className="px-4 py-3">Voucher</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-gray-100">
              {approvedExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-mono text-brand-blue">{e.voucherNumber}</td>
                  <td className="px-4 py-3">{e.title}</td>
                  <td className="px-4 py-3">{e.category.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3">{e.status}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{formatNaira(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LedgerTable({
  rows,
}: {
  rows: Array<{ name: string; meta: string; billed: number; paid: number; outstanding: number }>;
}) {
  return (
    <div className="md-surface overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-brand-gray-50 border-b border-brand-gray-200 text-left text-[10px] uppercase text-brand-gray-500">
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3 text-right">Billed</th>
            <th className="px-4 py-3 text-right">Paid</th>
            <th className="px-4 py-3 text-right">Outstanding</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-gray-100">
          {rows.map((r) => (
            <tr key={r.name}>
              <td className="px-4 py-3">
                <p className="font-bold text-brand-charcoal">{r.name}</p>
                <p className="text-brand-gray-400">{r.meta}</p>
              </td>
              <td className="px-4 py-3 text-right font-mono">{formatNaira(r.billed)}</td>
              <td className="px-4 py-3 text-right font-mono text-emerald-700">{formatNaira(r.paid)}</td>
              <td className="px-4 py-3 text-right font-mono font-bold text-rose-600">{formatNaira(r.outstanding)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
