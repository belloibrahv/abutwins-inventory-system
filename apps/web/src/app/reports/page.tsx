'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Repeat,
  RotateCcw,
  Package,
  Wallet,
  Building2,
  Users,
  ShieldCheck,
  Download,
  Printer,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
} from 'lucide-react';
import {
  mockFinancialSummary,
  mockCustomerDueBalances,
  mockSupplierDueBalances,
  mockSwapDeals,
  mockExpenses,
  mockReturns,
} from '@/lib/mockData';

export default function FinancialReportsPage() {
  const [period, setPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ALL_ROUNDER'>('MONTHLY');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'DEBTORS_CREDITORS' | 'SWAPS_RETURNS' | 'EXPENSES'>('OVERVIEW');

  // Dynamic values depending on period selection
  const multiplier = period === 'DAILY' ? 0.04 : period === 'WEEKLY' ? 0.25 : 1;

  const grossSales = Math.round(mockFinancialSummary.grossSalesAmount * multiplier);
  const downSalesReturns = Math.round(mockFinancialSummary.returnsAndDownSalesAmount * multiplier);
  const netSales = grossSales - downSalesReturns;

  const swapVolume = Math.round(mockFinancialSummary.totalSwapCashTopUps * multiplier);
  const tradeInValuation = Math.round(mockFinancialSummary.totalTradeInValuation * multiplier);

  const totalPurchases = Math.round(mockFinancialSummary.totalPurchasesAmount * multiplier);
  const supplierReturns = Math.round(mockFinancialSummary.totalSupplierReturnsAmount * multiplier);

  const totalExpenses = Math.round(mockFinancialSummary.totalExpensesAmount * multiplier);
  const costOfGoods = Math.round(grossSales * 0.82);
  const grossProfit = netSales - costOfGoods;
  const netProfit = grossProfit - totalExpenses;

  const totalCustomerDebt = mockCustomerDueBalances.reduce((sum, c) => sum + c.outstandingBalance, 0);
  const totalSupplierPayable = mockSupplierDueBalances.reduce((sum, s) => sum + s.outstandingPayable, 0);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-brand-blue-dark">Financial & Operational Reports</h1>
              <p className="text-sm text-brand-gray-500">
                Consolidated P&L, down sales reconciliation, customer/supplier debt, and multi-branch performance.
              </p>
            </div>
          </div>
        </div>

        {/* Time Period Filter Pills */}
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-brand-gray-200 shadow-sm">
          {(['DAILY', 'WEEKLY', 'MONTHLY', 'ALL_ROUNDER'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                period === p
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'text-brand-charcoal hover:bg-brand-gray-100'
              }`}
            >
              {p === 'DAILY' ? 'Today (Daily)' : p === 'WEEKLY' ? 'This Week' : p === 'MONTHLY' ? 'This Month' : 'All-Rounder (All Time)'}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-3 border-b border-brand-gray-200 pb-2">
        <button
          onClick={() => setActiveTab('OVERVIEW')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'OVERVIEW'
              ? 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20'
              : 'text-brand-gray-600 hover:text-brand-blue'
          }`}
        >
          Executive P&L & Net Sales
        </button>
        <button
          onClick={() => setActiveTab('DEBTORS_CREDITORS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'DEBTORS_CREDITORS'
              ? 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20'
              : 'text-brand-gray-600 hover:text-brand-blue'
          }`}
        >
          Due Pay (Customer Debt & Supplier Payables)
        </button>
        <button
          onClick={() => setActiveTab('SWAPS_RETURNS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'SWAPS_RETURNS'
              ? 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20'
              : 'text-brand-gray-600 hover:text-brand-blue'
          }`}
        >
          Swap Deals & Down Sales Impact
        </button>
        <button
          onClick={() => setActiveTab('EXPENSES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'EXPENSES'
              ? 'bg-brand-blue/10 text-brand-blue border border-brand-blue/20'
              : 'text-brand-gray-600 hover:text-brand-blue'
          }`}
        >
          Operating Expenses Breakdown
        </button>
      </div>

      {/* Tab Content: OVERVIEW */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Main Financial Health KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {/* Gross vs Net Sales */}
            <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm relative overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Net Sales (Actual)</span>
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-black text-brand-blue-dark">₦{netSales.toLocaleString()}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px]">
                <span className="text-brand-gray-500 font-medium">Gross: ₦{grossSales.toLocaleString()}</span>
                <span className="text-rose-600 font-bold">(-₦{downSalesReturns.toLocaleString()} returns)</span>
              </div>
            </div>

            {/* Total Purchases */}
            <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Total Purchases</span>
                <span className="p-1.5 rounded-lg bg-brand-blue/10 text-brand-blue">
                  <Package className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-black text-brand-charcoal">₦{totalPurchases.toLocaleString()}</p>
              <span className="text-[11px] text-brand-olive font-semibold">
                Less Supplier RMA: ₦{supplierReturns.toLocaleString()}
              </span>
            </div>

            {/* Operating Expenses */}
            <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Total Expenses</span>
                <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
                  <TrendingDown className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-black text-rose-600">₦{totalExpenses.toLocaleString()}</p>
              <span className="text-[11px] text-brand-gray-500 font-medium">Rent, Fuel, Logistics, Staff</span>
            </div>

            {/* Estimated Net Operating Profit */}
            <div className="p-5 rounded-2xl bg-emerald-700 text-white shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider">Net Operating Profit</span>
                <span className="p-1.5 rounded-lg bg-emerald-800 text-emerald-100">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <p className="text-3xl font-black mt-1">₦{netProfit.toLocaleString()}</p>
              <span className="text-[11px] text-emerald-200 font-semibold">
                Gross Margin: {Math.round((grossProfit / (netSales || 1)) * 100)}% | Net Margin:{' '}
                {Math.round((netProfit / (netSales || 1)) * 100)}%
              </span>
            </div>
          </div>

          {/* Detailed Statement Matrix */}
          <div className="rounded-2xl bg-white border border-brand-gray-200 shadow-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-brand-blue-dark">Comprehensive Operations & P&L Statement</h3>
            <div className="divide-y divide-brand-gray-100 text-xs">
              <div className="py-3 flex items-center justify-between font-semibold">
                <span className="text-brand-charcoal">1. Gross Sales Revenue (POS + Invoices)</span>
                <span className="font-mono text-brand-blue-dark">₦{grossSales.toLocaleString()}</span>
              </div>

              <div className="py-3 flex items-center justify-between text-rose-600 font-semibold bg-rose-50/50 px-3 rounded-lg">
                <span className="flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" />
                  2. Less: Customer Returns & Down Sales Adjustments
                </span>
                <span className="font-mono font-bold">- ₦{downSalesReturns.toLocaleString()}</span>
              </div>

              <div className="py-3 flex items-center justify-between font-bold bg-brand-cream/60 px-3 rounded-lg">
                <span className="text-brand-blue-dark text-sm">3. Adjusted Net Sales Revenue</span>
                <span className="font-mono text-sm text-brand-blue-dark">₦{netSales.toLocaleString()}</span>
              </div>

              <div className="py-3 flex items-center justify-between text-brand-gray-600">
                <span>4. Estimated Cost of Goods Sold (COGS - Devices at Cost Floor)</span>
                <span className="font-mono font-semibold">- ₦{costOfGoods.toLocaleString()}</span>
              </div>

              <div className="py-3 flex items-center justify-between font-bold">
                <span className="text-brand-charcoal">5. Gross Profit</span>
                <span className="font-mono text-emerald-700">₦{grossProfit.toLocaleString()}</span>
              </div>

              <div className="py-3 flex items-center justify-between text-rose-700 font-medium">
                <span>6. Total Operating Expenses (Ledger Vouchers)</span>
                <span className="font-mono font-semibold">- ₦{totalExpenses.toLocaleString()}</span>
              </div>

              <div className="py-3.5 flex items-center justify-between font-black text-sm bg-emerald-50 px-4 rounded-xl text-emerald-900 border border-emerald-200">
                <span>7. Final Net Operating Profit for Selected Period</span>
                <span className="font-mono text-base">₦{netProfit.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: DEBTORS & CREDITORS (DUE PAY) */}
      {activeTab === 'DEBTORS_CREDITORS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Customer Due Pay (Accounts Receivable) */}
            <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand-blue" />
                  <div>
                    <h3 className="font-bold text-brand-blue-dark text-sm">Customer Due Pay (Accounts Receivable)</h3>
                    <p className="text-[11px] text-brand-gray-500">Credit sales & unpaid customer balances</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-brand-gray-400 font-bold uppercase">Total Debt</span>
                  <p className="font-mono font-black text-rose-600 text-lg">₦{totalCustomerDebt.toLocaleString()}</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {mockCustomerDueBalances.map((debtor) => (
                  <div key={debtor.customerId} className="p-3.5 rounded-xl bg-brand-gray-50 border border-brand-gray-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-brand-charcoal">{debtor.customerName}</p>
                        <p className="text-[11px] text-brand-gray-500">{debtor.customerPhone}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-rose-600 font-black text-sm">
                          ₦{debtor.outstandingBalance.toLocaleString()}
                        </span>
                        <p className="text-[10px] text-brand-gray-400">Total Billed: ₦{debtor.totalCreditSales.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-brand-gray-200 flex items-center justify-between text-[11px] text-brand-gray-600">
                      <span>Invoice: {debtor.invoices[0]?.salesOrderRef}</span>
                      <span className="font-semibold text-amber-700">
                        Due: {new Date(debtor.invoices[0]?.dueDate || '').toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Supplier Due Pay (Accounts Payable) */}
            <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="font-bold text-brand-blue-dark text-sm">Supplier Due Pay (Accounts Payable)</h3>
                    <p className="text-[11px] text-brand-gray-500">Outstanding balances owed on shipment lots</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-brand-gray-400 font-bold uppercase">Total Payable</span>
                  <p className="font-mono font-black text-amber-700 text-lg">₦{totalSupplierPayable.toLocaleString()}</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {mockSupplierDueBalances.map((creditor) => (
                  <div key={creditor.supplierId} className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-brand-charcoal">{creditor.supplierName}</p>
                        <p className="text-[11px] text-brand-gray-500">{creditor.supplierPhone}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-amber-800 font-black text-sm">
                          ₦{creditor.outstandingPayable.toLocaleString()}
                        </span>
                        <p className="text-[10px] text-brand-gray-500">Paid: ₦{creditor.totalPaid.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-amber-500/20 flex items-center justify-between text-[11px] text-brand-gray-600">
                      <span>PO Ref: {creditor.pendingPOs[0]?.purchaseOrderRef}</span>
                      <span className="font-semibold text-emerald-800">
                        Order Date: {new Date(creditor.pendingPOs[0]?.createdAt || '').toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: SWAPS & RETURNS */}
      {activeTab === 'SWAPS_RETURNS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Swap Deals Analysis */}
            <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-brand-gray-200 pb-3">
                <Repeat className="w-5 h-5 text-brand-blue" />
                <h3 className="font-bold text-brand-blue-dark text-sm">Swap Deals & Trade-In Ingestion</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-brand-blue/5">
                  <span className="font-semibold text-brand-blue-dark">Total Swap Deals Executed</span>
                  <span className="font-bold text-brand-blue-dark">6 transactions</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-brand-gray-50">
                  <span className="font-semibold text-brand-charcoal">Trade-In Phones Value (Inward Inventory)</span>
                  <span className="font-bold text-brand-charcoal">₦2,950,000</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50">
                  <span className="font-semibold text-emerald-900">Cash Top-Up Difference Collected</span>
                  <span className="font-bold text-emerald-800">₦1,850,000</span>
                </div>
              </div>
            </div>

            {/* Down Sales Impact */}
            <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-brand-gray-200 pb-3">
                <RotateCcw className="w-5 h-5 text-rose-600" />
                <h3 className="font-bold text-brand-blue-dark text-sm">Customer Returns & Down Sales Reductions</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                  <div className="flex items-center justify-between font-bold text-rose-900">
                    <span>iPhone 14 128GB (RMA-2026-000019)</span>
                    <span>- ₦840,000</span>
                  </div>
                  <p className="text-[11px] text-rose-700">
                    Battery health fault reported. Auto-deducted from today&apos;s net sales figures.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: EXPENSES */}
      {activeTab === 'EXPENSES' && (
        <div className="rounded-2xl bg-white border border-brand-gray-200 shadow-sm p-6 space-y-4">
          <h3 className="font-bold text-brand-blue-dark text-sm">Operating Expenses by Department & Category</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <span className="font-bold text-amber-900">Power & Fuel (Generators)</span>
              <p className="text-xl font-black text-amber-900">₦240,000</p>
              <p className="text-[11px] text-amber-700">38.7% of total running costs</p>
            </div>

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
              <span className="font-bold text-brand-blue-dark">Technical Workshop & Tools</span>
              <p className="text-xl font-black text-brand-blue-dark">₦185,000</p>
              <p className="text-[11px] text-brand-blue">29.8% repair station supplies</p>
            </div>

            <div className="p-4 rounded-xl bg-brand-cream border border-brand-gray-300 space-y-1">
              <span className="font-bold text-brand-charcoal">Shop Rent & Facilities</span>
              <p className="text-xl font-black text-brand-charcoal">₦120,000</p>
              <p className="text-[11px] text-brand-gray-600">19.4% facility levies</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
