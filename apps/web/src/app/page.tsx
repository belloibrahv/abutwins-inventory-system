'use client';

import React from 'react';
import Link from 'next/link';
import {
  PackageCheck,
  Truck,
  Wrench,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  Clock,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';
import { useOfflineSync } from '@/offline/useOfflineSync';
import { formatNaira } from '@/lib/format';
import {
  mockFinancialSummary,
  mockCustomerDueBalances,
  mockSupplierDueBalances,
} from '@/lib/mockData';
import { canAccessRoute } from '@/lib/rbac';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { devices, returns, repairs, auditEvents, currentLocationId, locations, salesOrders, expenses, customers, suppliers, swaps } =
    useAppStore();
  const { isOnline, pendingCount, conflictCount } = useOfflineSync();

  const currentLocation = locations.find((l) => l.id === currentLocationId);
  const role = session?.user?.role;
  const locationDevices = devices.filter((d) => d.currentLocationId === currentLocationId);

  const totalValuation = locationDevices.reduce((sum, d) => sum + d.costPrice, 0);
  const availableCount = locationDevices.filter((d) => d.status === 'AVAILABLE' || d.status === 'AT_STORE').length;
  const inTransitCount = devices.filter((d) => d.status === 'IN_TRANSIT').length;
  const repairingCount = devices.filter((d) => d.status === 'REPAIRING').length;
  const returnsCount = returns.filter((r) => r.status === 'INSPECTING' || r.status === 'REQUESTED').length;

  const liveGross = salesOrders.reduce((sum, s) => sum + s.totalAmount, 0);
  const liveExpenses = expenses.filter((e) => e.status === 'APPROVED').reduce((sum, e) => sum + e.amount, 0);
  const liveAR = customers.reduce((sum, c) => sum + (c.outstanding || 0), 0);
  const liveAP = suppliers.reduce((sum, s) => sum + (s.outstanding || 0), 0);
  const liveSwapTopUp = swaps.reduce((sum, s) => sum + (s.amountPaid || 0), 0);

  const fs = mockFinancialSummary;
  const netSales = liveGross || (fs.netSalesAmount as number);
  const downSales = fs.returnsAndDownSalesAmount as number;
  const cogs = Math.round(netSales * 0.82);
  const netProfit = netSales - cogs - (liveExpenses || (fs.totalExpensesAmount as number));
  const profitMargin = netSales > 0 ? ((netProfit / netSales) * 100).toFixed(1) : '0';
  const customerDebt = liveAR || mockCustomerDueBalances.reduce((sum, c) => sum + c.outstandingBalance, 0);
  const supplierDebt = liveAP || mockSupplierDueBalances.reduce((sum, s) => sum + s.outstandingPayable, 0);

  return (
    <div className="space-y-8">
      {/* Top Banner / Location Context */}
      <div className="rounded-2xl brand-gradient-header text-white p-6 md:p-8 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="absolute right-0 -bottom-10 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-olive text-white text-xs font-bold shadow-xs">
            <span>Authoritative Source of Truth</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight font-heading text-white">
            Welcome back, {session?.user?.name?.split(' ')[0] || 'team'}
          </h1>
          <p className="text-sm text-brand-cream/80 font-medium">
            Active Hub: <strong className="text-white">{currentLocation?.name || 'No location'}</strong>
            {currentLocation?.code ? ` (${currentLocation.code})` : ''}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2.5">
          {(status === 'loading' || canAccessRoute(role, '/receiving')) && (
            <Link
              href="/receiving"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-olive hover:bg-brand-olive-hover text-white text-xs font-bold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Scan Intake</span>
            </Link>
          )}
          {(status === 'loading' || canAccessRoute(role, '/transfers')) && (
            <Link
              href="/transfers"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all backdrop-blur-sm"
            >
              <Truck className="w-4 h-4" />
              <span>Transfer Hub</span>
            </Link>
          )}
          {(status === 'loading' || canAccessRoute(role, '/sales')) && (
            <Link
              href="/sales"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-blue hover:bg-brand-cream text-xs font-bold transition-all shadow-sm"
            >
              <TrendingUp className="w-4 h-4" />
              <span>POS Checkout</span>
            </Link>
          )}
        </div>
      </div>

      {/* Executive Financial Performance Banner */}
      <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-brand-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue">
              <TrendingUp className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-brand-blue-dark">Monthly Financial & Operations Snapshot</h2>
              <p className="text-[11px] text-brand-gray-500">
                August 2026 period · net sales after returns, plus customer and supplier ledgers.
              </p>
            </div>
          </div>
          <Link
            href="/reports"
            className="text-xs font-bold text-brand-blue hover:text-brand-blue-dark flex items-center gap-1"
          >
            Full Financial Reports <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-brand-blue/5 border border-brand-blue/10">
            <span className="text-[10px] font-bold uppercase text-brand-gray-500">Adjusted Net Sales</span>
            <p className="text-xl font-black text-brand-blue-dark mt-0.5">{formatNaira(netSales)}</p>
            <span className="text-[10px] text-rose-600 font-bold">-{formatNaira(downSales)} returns</span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-[10px] font-bold uppercase text-emerald-800">Net Operating Profit</span>
            <p className="text-xl font-black text-emerald-800 mt-0.5">{formatNaira(netProfit)}</p>
            <span className="text-[10px] text-emerald-700 font-semibold">{profitMargin}% net profit margin</span>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-[10px] font-bold uppercase text-amber-800">Swap Deals Volume</span>
            <p className="text-xl font-black text-amber-900 mt-0.5">{formatNaira(liveSwapTopUp || fs.totalSwapCashTopUps)}</p>
            <span className="text-[10px] text-amber-700 font-semibold">{swaps.length || fs.totalSwapDealsCount} trade-in upgrades</span>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
            <span className="text-[10px] font-bold uppercase text-rose-800">Customer Due Pay (A/R)</span>
            <p className="text-xl font-black text-rose-700 mt-0.5">{formatNaira(customerDebt)}</p>
            <span className="text-[10px] text-rose-600 font-semibold">{customers.filter((c) => (c.outstanding || 0) > 0).length || mockCustomerDueBalances.length} outstanding debtors</span>
          </div>

          <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200">
            <span className="text-[10px] font-bold uppercase text-purple-800">Supplier Due Pay (A/P)</span>
            <p className="text-xl font-black text-purple-900 mt-0.5">{formatNaira(supplierDebt)}</p>
            <span className="text-[10px] text-purple-700 font-semibold">Pending shipment balance</span>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-brand-blue-dark">BI mix — sales, expenses, cash, AR</h2>
            <p className="text-[11px] text-brand-gray-500">Bars scale to the largest figure in this snapshot.</p>
          </div>
          <Link href="/accounting" className="text-xs font-bold text-brand-blue">Open accounting</Link>
        </div>
        {[
          { label: 'Net sales', value: netSales, color: 'bg-brand-blue' },
          { label: 'Net profit', value: Math.max(0, netProfit), color: 'bg-emerald-600' },
          { label: 'Customer AR', value: customerDebt, color: 'bg-rose-500' },
          { label: 'Supplier AP', value: supplierDebt, color: 'bg-amber-500' },
        ].map((row) => {
          const max = Math.max(netSales, netProfit, customerDebt, supplierDebt, 1);
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span>{row.label}</span>
                <span className="font-mono">{formatNaira(row.value)}</span>
              </div>
              <div className="h-2 rounded-full bg-brand-gray-100 overflow-hidden">
                <div className={`h-full ${row.color} rounded-full`} style={{ width: `${Math.min(100, (row.value / max) * 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Valuation */}
        <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
          <div className="flex items-center justify-between text-brand-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">Total Stock On-Hand</span>
            <span className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-heading text-brand-charcoal">
            {formatNaira(totalValuation)}
          </p>
          <p className="text-[11px] text-brand-gray-500 mt-1 font-medium">
            {locationDevices.length} units at this hub · {devices.length} org-wide
          </p>
        </div>

        {/* Card 2: Available Devices */}
        <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
          <div className="flex items-center justify-between text-brand-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-olive-dark">Ready for Sale</span>
            <span className="p-2 rounded-xl bg-brand-olive/15 text-brand-olive-dark">
              <PackageCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-heading text-brand-charcoal">
            {availableCount}
          </p>
          <p className="text-[11px] text-emerald-600 mt-1 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Verified available stock
          </p>
        </div>

        {/* Card 3: In-Transit Transfers */}
        <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
          <div className="flex items-center justify-between text-brand-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-blue">In-Transit</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-heading text-brand-charcoal">
            {inTransitCount}
          </p>
          <p className="text-[11px] text-brand-gray-500 mt-1 font-medium">
            Inter-warehouse movements
          </p>
        </div>

        {/* Card 4: Repairs & Returns */}
        <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
          <div className="flex items-center justify-between text-brand-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">Reverse Logistics</span>
            <span className="p-2 rounded-xl bg-red-50 text-red-600">
              <Wrench className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-heading text-brand-charcoal">
            {repairingCount + returnsCount}
          </p>
          <p className="text-[11px] text-brand-gray-500 mt-1 font-medium">
            {repairingCount} in repair, {returnsCount} in RMA
          </p>
        </div>
      </div>

      {/* Sync & Integrity Alert Bar */}
      {(conflictCount > 0 || pendingCount > 0 || !isOnline) && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
            conflictCount > 0
              ? 'bg-red-50 border-red-200 text-red-800'
              : !isOnline
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-brand-olive/10 border-brand-olive/30 text-brand-charcoal'
          }`}
        >
          <div className="flex items-center gap-3">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${
                conflictCount > 0 ? 'text-red-600' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="text-xs font-bold">
                {conflictCount > 0
                  ? `${conflictCount} Synchronization Conflict Detected!`
                  : !isOnline
                  ? 'System Operating in Offline Mode'
                  : `${pendingCount} Local Transactions Pending Cloud Synchronization`}
              </p>
              <p className="text-xs opacity-80">
                {conflictCount > 0
                  ? 'Review required to prevent authoritative state overwrites.'
                  : 'All scans and operations are stored in local IndexedDB.'}
              </p>
            </div>
          </div>
          <Link
            href="/sync"
            className="px-3.5 py-1.5 rounded-xl bg-white border border-brand-gray-200 shadow-xs text-xs font-bold text-brand-charcoal hover:bg-brand-gray-50 shrink-0"
          >
            Open Sync Studio
          </Link>
        </div>
      )}

      {/* Bottom Grid: Live Activity Stream & Recent Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Serialized Devices */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-brand-gray-200 shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                Active Serialized Devices
              </h2>
              <p className="text-xs text-brand-gray-500 font-medium">
                Live snapshot of tracked IMEIs at {currentLocation?.name || 'current hub'}
              </p>
            </div>
            <Link
              href="/devices"
              className="text-xs font-bold text-brand-blue hover:text-brand-blue-hover flex items-center gap-1"
            >
              <span>View All Devices</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-brand-gray-100 text-brand-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="pb-3">Product / SKU</th>
                  <th className="pb-3">IMEI 1</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Condition</th>
                  <th className="pb-3">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-gray-100 font-medium">
                {(locationDevices.length ? locationDevices : devices).slice(0, 5).map((device) => (
                  <tr key={device.id} className="hover:bg-brand-gray-50/80 transition-colors">
                    <td className="py-3">
                      <div className="font-bold text-brand-charcoal">{device.productName}</div>
                      <div className="text-[10px] text-brand-gray-400">{device.productSku}</div>
                    </td>
                    <td className="py-3 font-mono font-bold text-brand-blue">{device.imei1}</td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue/10 text-brand-blue border border-brand-blue/20">
                        {device.status}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive/15 text-brand-olive-dark">
                        {device.condition}
                      </span>
                    </td>
                    <td className="py-3 text-brand-gray-600">{device.currentLocationName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Live Activity Stream */}
        <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-blue" />
              <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                Operational Ledger
              </h2>
            </div>
            <Link
              href="/audit"
              className="text-xs font-bold text-brand-blue hover:text-brand-blue-hover"
            >
              Full Log
            </Link>
          </div>

          <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[340px] pr-1">
            {auditEvents.map((event) => (
              <div
                key={event.eventId}
                className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-100 flex items-start gap-3"
              >
                <div className="w-2 h-2 rounded-full bg-brand-blue mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-brand-charcoal truncate">
                      {event.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-brand-gray-400 shrink-0">
                      {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-brand-gray-600 mt-0.5 truncate">
                    By: {event.actorUserName}
                  </p>
                  {event.reason && (
                    <p className="text-[10px] text-brand-gray-500 italic mt-0.5">
                      &ldquo;{event.reason}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
