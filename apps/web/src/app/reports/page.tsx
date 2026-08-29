'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingDown,
  Repeat,
  RotateCcw,
  Package,
  Building2,
  Users,
  ShieldCheck,
  Download,
  ArrowUpRight,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';
import { livePnL } from '@/lib/accounting';
import { stockAging } from '@/lib/policy';
import { downloadCsv, whatsappUrl } from '@/lib/whatsapp';

export default function FinancialReportsPage() {
  const {
    salesOrders,
    returns,
    swaps,
    expenses,
    customers,
    suppliers,
    cashMovements,
    devices,
    whatsapp,
    purchaseOrders,
    purchaseReturns,
  } = useAppStore();
  const [period, setPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_ROUNDER'>('MONTHLY');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DEBTORS_CREDITORS' | 'SWAPS_RETURNS' | 'EXPENSES' | 'BRANCH'>('OVERVIEW');

  const pnl = livePnL({
    sales: salesOrders,
    returns,
    expenses,
    devices,
    purchaseOrders,
    purchaseReturns,
    swaps,
    customers,
    suppliers,
    cashMovements,
    period,
  });
  const liveSwapTopUp = pnl.swapTopUp;
  const liveTradeIn = pnl.tradeIn;
  const liveCustomerDebt = pnl.customerDebt;
  const liveSupplierDebt = pnl.supplierDebt;
  const grossSales = pnl.grossSales;
  const downSalesReturns = pnl.returnsAmount;
  const netSales = pnl.netSales;
  const totalPurchases = pnl.totalPurchases;
  const supplierReturns = pnl.supplierReturns;
  const totalExpenses = pnl.totalExpenses;
  const costOfGoods = pnl.cogs;
  const grossProfit = pnl.grossProfit;
  const netProfit = pnl.netProfit;
  const cash = pnl.cash;

  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of expenses.filter((x) => x.status === 'APPROVED')) {
      map[e.category] = (map[e.category] || 0) + e.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const branchStock = useMemo(() => {
    const sellable = new Set([
      'AVAILABLE',
      'AT_STORE',
      'RESERVED',
      'TRANSFER_PENDING',
      'IN_TRANSIT',
      'REFURBISHED',
    ]);
    const map: Record<string, { name: string; units: number; value: number }> = {};
    for (const d of devices) {
      if (!sellable.has(d.status)) continue;
      const key = d.currentLocationId;
      if (!map[key]) map[key] = { name: d.currentLocationName, units: 0, value: 0 };
      map[key].units += 1;
      map[key].value += d.costPrice;
    }
    return Object.values(map);
  }, [devices]);

  const aging = useMemo(() => stockAging(devices), [devices]);

  const exportReport = () => {
    downloadCsv('abutwins-pnl.csv', [
      { line: 'Gross sales', amount: grossSales },
      { line: 'Returns / down sales', amount: -downSalesReturns },
      { line: 'Net sales', amount: netSales },
      { line: 'COGS', amount: -costOfGoods },
      { line: 'Gross profit', amount: grossProfit },
      { line: 'Operating expenses', amount: -totalExpenses },
      { line: 'Net operating profit', amount: netProfit },
      { line: 'Cash position', amount: cash.total },
    ]);
  };

  const shareWhatsApp = () => {
    const text = [
      `Abu Twins ${period} P&L`,
      `Net sales: ₦${netSales.toLocaleString()}`,
      `Net profit: ₦${netProfit.toLocaleString()}`,
      `Customer AR: ₦${liveCustomerDebt.toLocaleString()}`,
      `Supplier AP: ₦${liveSupplierDebt.toLocaleString()}`,
      `Cash position: ₦${cash.total.toLocaleString()}`,
    ].join('\n');
    window.open(whatsappUrl(whatsapp.businessNumber, text), '_blank');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-blue-dark">Advanced Financial Reports</h1>
            <p className="text-sm text-brand-gray-500">P&amp;L, ledgers, branch stock, and WhatsApp briefing</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportReport} className="md-btn-tonal text-xs py-2 px-3">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={shareWhatsApp} className="md-btn-primary text-xs py-2 px-3">
            Share on WhatsApp
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-brand-gray-200 shadow-sm flex-wrap">
        {(['DAILY', 'WEEKLY', 'MONTHLY', 'ALL_ROUNDER'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              period === p ? 'bg-brand-blue text-white shadow-sm' : 'text-brand-charcoal hover:bg-brand-gray-100'
            }`}
          >
            {p === 'DAILY' ? 'Today' : p === 'WEEKLY' ? 'This week' : p === 'MONTHLY' ? 'This month' : 'All time'}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 border-b border-brand-gray-200 pb-2 flex-wrap">
        {([
          ['OVERVIEW', 'Executive P&L'],
          ['DEBTORS_CREDITORS', 'AR / AP'],
          ['SWAPS_RETURNS', 'Swaps & returns'],
          ['EXPENSES', 'Expenses'],
          ['BRANCH', 'Branch stock'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              activeTab === id ? 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20' : 'text-brand-gray-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Kpi title="Net sales" value={netSales} hint={`Gross ${formatNaira(grossSales)}`} icon={<ArrowUpRight className="w-4 h-4" />} />
            <Kpi title="Purchases" value={totalPurchases} hint={`Less RMA ${formatNaira(supplierReturns)}`} icon={<Package className="w-4 h-4" />} />
            <Kpi title="Expenses" value={totalExpenses} negative hint="Approved vouchers" icon={<TrendingDown className="w-4 h-4" />} />
            <div className="p-5 rounded-2xl bg-emerald-700 text-white shadow-lg">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-emerald-200 uppercase">Net operating profit</span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black">{formatNaira(netProfit)}</p>
              <p className="text-[11px] text-emerald-200 mt-1">Cash position {formatNaira(cash.total)}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-brand-gray-200 p-6 space-y-2 text-xs">
            <h3 className="text-base font-bold text-brand-blue-dark mb-2">P&amp;L statement</h3>
            {[
              ['Gross sales', grossSales, false],
              ['Less returns / down sales', -downSalesReturns, true],
              ['Net sales', netSales, false],
              ['COGS', -costOfGoods, true],
              ['Gross profit', grossProfit, false],
              ['Operating expenses', -totalExpenses, true],
              ['Net operating profit', netProfit, false],
            ].map(([label, amount, muted]) => (
              <div key={String(label)} className={`py-2 flex justify-between ${muted ? 'text-rose-600' : 'text-brand-charcoal'} font-semibold`}>
                <span>{label as string}</span>
                <span className="font-mono">{formatNaira(amount as number)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'DEBTORS_CREDITORS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-brand-blue" />
              <h3 className="font-bold text-sm">Customer AR · {formatNaira(liveCustomerDebt)}</h3>
            </div>
            {customers.filter((c) => (c.outstanding || 0) > 0).map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-brand-gray-50 flex justify-between text-xs">
                <div>
                  <p className="font-bold">{c.name}</p>
                  <p className="text-brand-gray-400">{c.phone}</p>
                </div>
                <p className="font-mono font-black text-rose-600">{formatNaira(c.outstanding || 0)}</p>
              </div>
            ))}
          </div>
          <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-600" />
              <h3 className="font-bold text-sm">Supplier AP · {formatNaira(liveSupplierDebt)}</h3>
            </div>
            {suppliers.filter((s) => (s.outstanding || 0) > 0).map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-amber-50 flex justify-between text-xs">
                <div>
                  <p className="font-bold">{s.name}</p>
                  <p className="text-brand-gray-400">{s.phone}</p>
                </div>
                <p className="font-mono font-black text-amber-800">{formatNaira(s.outstanding || 0)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'SWAPS_RETURNS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white border space-y-3">
            <div className="flex items-center gap-2"><Repeat className="w-5 h-5 text-brand-blue" /><h3 className="font-bold text-sm">Swap deals</h3></div>
            <p className="text-xs">Deals: <strong>{swaps.length}</strong></p>
            <p className="text-xs">Trade-in stock value: <strong>{formatNaira(liveTradeIn)}</strong></p>
            <p className="text-xs">Cash top-ups: <strong>{formatNaira(liveSwapTopUp)}</strong></p>
          </div>
          <div className="p-6 rounded-2xl bg-white border space-y-3">
            <div className="flex items-center gap-2"><RotateCcw className="w-5 h-5 text-rose-600" /><h3 className="font-bold text-sm">Returns</h3></div>
            {returns.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-rose-50 text-xs">
                <p className="font-bold">{r.productName} · {r.referenceNumber}</p>
                <p className="text-rose-700">{r.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'EXPENSES' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {expenseByCategory.map(([cat, amount]) => (
            <div key={cat} className="p-4 rounded-xl bg-white border">
              <p className="text-xs font-bold text-brand-gray-500">{cat.replace(/_/g, ' ')}</p>
              <p className="text-xl font-black mt-1">{formatNaira(amount)}</p>
              <p className="text-[11px] text-brand-gray-400">{totalExpenses ? Math.round((amount / totalExpenses) * 100) : 0}% of spend</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'BRANCH' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: '0–30 days', bucket: aging.d30 },
              { label: '31–90 days', bucket: aging.d90 },
              { label: '90+ days', bucket: aging.older },
            ].map((row) => (
              <div key={row.label} className="md-surface p-4">
                <p className="text-xs font-bold text-brand-gray-500 uppercase">{row.label}</p>
                <p className="text-xl font-black mt-1">{formatNaira(row.bucket.value)}</p>
                <p className="text-[11px] text-brand-gray-400">{row.bucket.units} serialized units</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-brand-gray-500">
            Stock aging uses specific-ID / FIFO cost on each IMEI. Sold and written-off units are excluded.
          </p>
          {branchStock.map((b) => (
            <div key={b.name} className="md-surface p-4 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm">{b.name}</p>
                <p className="text-xs text-brand-gray-400">{b.units} serialized units</p>
              </div>
              <p className="font-mono font-black">{formatNaira(b.value)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Kpi({
  title,
  value,
  hint,
  negative,
  icon,
}: {
  title: string;
  value: number;
  hint: string;
  negative?: boolean;
  icon: React.ReactNode;
}) {
  return (
    <div className="p-5 rounded-2xl bg-white border border-brand-gray-200">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-bold text-brand-gray-500 uppercase">{title}</span>
        <span className="p-1.5 rounded-lg bg-brand-blue/10 text-brand-blue">{icon}</span>
      </div>
      <p className={`text-2xl font-black ${negative ? 'text-rose-600' : 'text-brand-charcoal'}`}>{formatNaira(value)}</p>
      <p className="text-[11px] text-brand-gray-500 mt-1">{hint}</p>
    </div>
  );
}
