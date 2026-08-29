'use client';

import React, { useState } from 'react';
import {
  Boxes,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ScanLine,
  ShieldCheck,
  Plus,
  Building2,
  Store,
  Warehouse,
  Wrench,
  AlertTriangle,
  Scale,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';

export default function InventoryPage() {
  const { products, devices, currentLocationId, locations, submitStockCount, inventoryCounts } = useAppStore();
  const [activeTab, setActiveTab] = useState<'branch_matrix' | 'balances' | 'reconciliation'>('branch_matrix');

  // Multi-branch state
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');

  // Stock count & reconciliation state
  const [countLocationId, setCountLocationId] = useState('loc-ikj-store');
  const [countInputImei, setCountInputImei] = useState('');
  const [countedImeis, setCountedImeis] = useState<string[]>([]);
  const [isCountCompleted, setIsCountCompleted] = useState(false);
  const [isBalanced, setIsBalanced] = useState(false);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [showBalancingModal, setShowBalancingModal] = useState(false);

  const currentLocation = locations.find((l) => l.id === currentLocationId);

  const liveBranchSummaries = locations
    .filter((l) => !l.isVirtual)
    .map((loc) => {
      const locDevices = devices.filter((d) => d.currentLocationId === loc.id);
      const available = locDevices.filter((d) => d.status === 'AVAILABLE' || d.status === 'AT_STORE');
      const reserved = locDevices.filter((d) => d.status === 'RESERVED' || d.status === 'IN_TRANSIT');
      const productMap = new Map<string, { productId: string; productName: string; sku: string; quantityOnHand: number }>();
      locDevices.forEach((d) => {
        const existing = productMap.get(d.productId);
        if (existing) existing.quantityOnHand += 1;
        else productMap.set(d.productId, { productId: d.productId, productName: d.productName, sku: d.productSku, quantityOnHand: 1 });
      });
      return {
        locationId: loc.id,
        locationName: loc.name,
        locationCode: loc.code,
        totalAvailableDevices: available.length,
        totalReservedDevices: reserved.length,
        totalInTransitDevices: locDevices.filter((d) => d.status === 'IN_TRANSIT').length,
        totalStockValue: locDevices.reduce((sum, d) => sum + d.costPrice, 0),
        products: Array.from(productMap.values()),
      };
    });

  // Filter devices in target count location
  const countLocationDevices = devices.filter(
    (d) =>
      d.currentLocationId === countLocationId &&
      d.status !== 'SOLD' &&
      d.status !== 'WRITTEN_OFF' &&
      d.status !== 'DISPOSED'
  );
  const expectedImeis = countLocationDevices.map((d) => d.imei1);

  // Group by product
  const productBalances = products.map((prod) => {
    const matching = countLocationDevices.filter((d) => d.productId === prod.id);
    const available = matching.filter((d) => d.status === 'AVAILABLE' || d.status === 'AT_STORE').length;
    const reserved = matching.filter((d) => d.status === 'RESERVED' || d.status === 'IN_TRANSIT').length;
    const total = matching.length;
    const valuation = matching.reduce((sum, d) => sum + d.costPrice, 0);

    return {
      product: prod,
      total,
      available,
      reserved,
      valuation,
    };
  });

  const handleAddCountImei = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = countInputImei.trim();
    if (!clean) return;
    if (!countedImeis.includes(clean)) {
      setCountedImeis((prev) => [clean, ...prev]);
    }
    setCountInputImei('');
  };

  const missingImeis = expectedImeis.filter((imei) => !countedImeis.includes(imei));
  const unexpectedImeis = countedImeis.filter((imei) => !expectedImeis.includes(imei));

  const handleCommitStockBalancing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustmentReason) return;
    submitStockCount({
      locationId: countLocationId,
      scannedImeis: countedImeis,
      adjustmentReason,
    });
    setIsBalanced(true);
    setShowBalancingModal(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-brand-blue-dark">
                Multi-Branch Stock Matrix & Reconciliation
              </h1>
              <p className="text-xs text-brand-gray-500 font-medium">
                Per-branch inventory segregation, individual shop availability, and physical audit balancing.
              </p>
            </div>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-white p-1 rounded-2xl border border-brand-gray-200 shadow-sm gap-1 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('branch_matrix')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'branch_matrix' ? 'bg-brand-blue text-white shadow-sm' : 'text-brand-charcoal hover:bg-brand-gray-100'
            }`}
          >
            Multi-Branch Stock Trail
          </button>
          <button
            onClick={() => setActiveTab('balances')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'balances' ? 'bg-brand-blue text-white shadow-sm' : 'text-brand-charcoal hover:bg-brand-gray-100'
            }`}
          >
            Balances by Model
          </button>
          <button
            onClick={() => setActiveTab('reconciliation')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'reconciliation' ? 'bg-brand-olive text-white shadow-sm' : 'text-brand-charcoal hover:bg-brand-gray-100'
            }`}
          >
            Cycle Count & Stock Balancing
          </button>
        </div>
      </div>

      {/* Tab 1: MULTI-BRANCH STOCK TRAIL (SEGREGATION) */}
      {activeTab === 'branch_matrix' && (
        <div className="space-y-6">
          {/* Branch Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {liveBranchSummaries.map((branch) => (
              <div
                key={branch.locationId}
                className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-4 hover:border-brand-blue/40 transition-all"
              >
                <div className="flex items-center justify-between border-b border-brand-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue">
                      {branch.locationCode.startsWith('WH') ? (
                        <Warehouse className="w-5 h-5" />
                      ) : (
                        <Store className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-brand-blue-dark">{branch.locationName}</h3>
                      <span className="font-mono text-[10px] text-brand-gray-400 font-bold">
                        CODE: {branch.locationCode}
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-brand-olive/15 text-brand-olive-dark">
                    {branch.totalAvailableDevices} Units
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-brand-gray-600">
                    <span>Available On Shelf:</span>
                    <span className="font-bold text-emerald-700">{branch.totalAvailableDevices} units</span>
                  </div>
                  <div className="flex justify-between text-brand-gray-600">
                    <span>Reserved / Holding:</span>
                    <span className="font-bold text-amber-700">{branch.totalReservedDevices} units</span>
                  </div>
                  <div className="flex justify-between text-brand-gray-600">
                    <span>In-Transit Allocation:</span>
                    <span className="font-bold text-brand-blue">{branch.totalInTransitDevices} units</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-brand-gray-100 font-bold">
                    <span className="text-brand-charcoal">Branch Stock Valuation:</span>
                    <span className="font-mono text-brand-blue-dark">{formatNaira(branch.totalStockValue)}</span>
                  </div>
                </div>

                {/* Granular Model Breakdown */}
                <div className="pt-2 border-t border-brand-gray-100 space-y-1.5">
                  <span className="text-[10px] font-bold text-brand-gray-400 uppercase tracking-wider">
                    Model Quantities on Shelf
                  </span>
                  {branch.products.map((p: any) => (
                    <div key={p.productId} className="flex items-center justify-between text-[11px] bg-brand-gray-50 p-2 rounded-lg">
                      <span className="font-medium text-brand-charcoal truncate max-w-[180px]">{p.productName}</span>
                      <span className="font-bold text-brand-blue-dark bg-white px-2 py-0.5 rounded border border-brand-gray-200">
                        {p.quantityOnHand} units
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: BALANCES BY MODEL */}
      {activeTab === 'balances' && (
        <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
          <div className="p-4 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
            <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
              {currentLocation?.name} Stock Matrix
            </span>
            <span className="text-xs font-bold text-brand-gray-500">
              Total Units: {countLocationDevices.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-brand-gray-50 border-b border-brand-gray-200 text-brand-gray-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">SKU / Barcode</th>
                  <th className="py-3 px-4 text-center">Available</th>
                  <th className="py-3 px-4 text-center">Reserved / Transit</th>
                  <th className="py-3 px-4 text-center">Total On-Hand</th>
                  <th className="py-3 px-4 text-right">Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-gray-100 font-medium">
                {productBalances.map(({ product, total, available, reserved, valuation }) => (
                  <tr key={product.id} className="hover:bg-brand-gray-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-brand-charcoal">
                      {product.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-brand-gray-500">
                      {product.sku}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        {available}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                        {reserved}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-brand-charcoal text-xs">
                      {total}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-brand-blue font-heading">
                      ₦{valuation.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: PHYSICAL COUNT CYCLE & STOCK BALANCING */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                  Cycle Stock Audit & Variance Reconciliation
                </h2>
                <p className="text-xs text-brand-gray-500 mt-0.5">
                  Freeze inventory state, scan physical shelf IMEIs, and execute official stock balancing adjustments.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={countLocationId}
                  onChange={(e) => {
                    setCountLocationId(e.target.value);
                    setCountedImeis([]);
                    setIsCountCompleted(false);
                    setIsBalanced(false);
                  }}
                  className="px-3 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white font-semibold"
                >
                  {locations.filter((l) => !l.isVirtual).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setIsCountCompleted(true)}
                  disabled={countedImeis.length === 0}
                  className="px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-40 text-white text-xs font-bold shadow-sm"
                >
                  Generate Variance Report
                </button>
              </div>
            </div>

            {/* Scan Box */}
            <form onSubmit={handleAddCountImei} className="flex gap-3 pt-2">
              <input
                type="text"
                autoFocus
                value={countInputImei}
                onChange={(e) => setCountInputImei(e.target.value)}
                placeholder="Scan physical device IMEI during inventory count..."
                className="flex-1 px-4 py-3 bg-brand-gray-50 rounded-xl border border-brand-gray-300 font-mono text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
              />
              <button
                type="submit"
                className="px-6 py-3 bg-brand-olive hover:bg-brand-olive-hover text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2"
              >
                <ScanLine className="w-4 h-4" />
                <span>Count Unit</span>
              </button>
            </form>
          </div>

          {inventoryCounts.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-brand-gray-200 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-brand-gray-400">Submitted counts</p>
              {inventoryCounts.slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center justify-between text-xs gap-3">
                  <span className="font-mono font-bold text-brand-blue">{c.referenceNumber}</span>
                  <span className="text-brand-gray-500 truncate">
                    {c.locationName} · variance {c.varianceUnits} · {c.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Variance Report Section */}
          {isCountCompleted && (
            <div className="space-y-6 animate-in fade-in">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Card 1: Counted */}
                <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
                  <span className="text-xs font-bold text-brand-blue uppercase tracking-wider">
                    Total Physical Counted
                  </span>
                  <p className="text-2xl font-extrabold font-heading text-brand-charcoal mt-1">
                    {countedImeis.length} Units
                  </p>
                  <div className="mt-3 max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono text-brand-gray-600">
                    {countedImeis.map((imei) => (
                      <div key={imei} className="p-1 rounded bg-brand-gray-50">
                        {imei}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card 2: Missing Units (Discrepancy) */}
                <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-card">
                  <span className="text-xs font-bold text-red-600 uppercase tracking-wider">
                    Missing from Shelves ({missingImeis.length})
                  </span>
                  <p className="text-2xl font-extrabold font-heading text-red-600 mt-1">
                    -{missingImeis.length} Units
                  </p>
                  <div className="mt-3 max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono text-red-700">
                    {missingImeis.length === 0 ? (
                      <p className="text-xs text-brand-gray-400 font-sans">Zero missing units ✓</p>
                    ) : (
                      missingImeis.map((imei) => (
                        <div key={imei} className="p-1 rounded bg-red-50">
                          {imei}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Card 3: Unexpected / Misplaced */}
                <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-card">
                  <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                    Unexpected / Foreign IMEIs ({unexpectedImeis.length})
                  </span>
                  <p className="text-2xl font-extrabold font-heading text-amber-600 mt-1">
                    +{unexpectedImeis.length} Units
                  </p>
                  <div className="mt-3 max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono text-amber-700">
                    {unexpectedImeis.length === 0 ? (
                      <p className="text-xs text-brand-gray-400 font-sans">No foreign units found ✓</p>
                    ) : (
                      unexpectedImeis.map((imei) => (
                        <div key={imei} className="p-1 rounded bg-amber-50">
                          {imei}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Stock Balancing CTA */}
              <div className="p-6 rounded-2xl bg-white border border-brand-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-brand-blue-dark text-sm">
                    Reconciliation Action & Ledger Balancing
                  </h3>
                  <p className="text-xs text-brand-gray-500">
                    {isBalanced
                      ? '✓ Variance submitted. Missing units write-off waits on auditor approval.'
                      : 'Sync system expected counts to physical verified counts with immutable audit justification.'}
                  </p>
                </div>

                {!isBalanced ? (
                  <button
                    onClick={() => setShowBalancingModal(true)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md flex items-center gap-2"
                  >
                    <Scale className="w-4 h-4" />
                    <span>Balance Stock on System</span>
                  </button>
                ) : (
                  <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Stock Balanced & Synced
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stock Balancing Modal */}
      {showBalancingModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-brand-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <Scale className="w-5 h-5" />
                <span>Confirm Stock Balancing Adjustment</span>
              </div>
              <button onClick={() => setShowBalancingModal(false)} className="text-brand-gray-400 font-bold">✕</button>
            </div>

            <form onSubmit={handleCommitStockBalancing} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-brand-gray-50 border border-brand-gray-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-brand-gray-500">System Count:</span>
                  <span className="font-bold text-brand-charcoal">{expectedImeis.length} units</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-gray-500">Physical Counted:</span>
                  <span className="font-bold text-emerald-700">{countedImeis.length} units</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-brand-gray-200 font-bold">
                  <span className="text-brand-charcoal">Net Variance:</span>
                  <span className="text-red-600">
                    {countedImeis.length - expectedImeis.length} units
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">
                  Mandatory Stock Balancing Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Approved monthly physical cycle count audit. Discrepancies logged to shrinkage investigation."
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBalancingModal(false)}
                  className="px-4 py-2 rounded-xl text-brand-gray-600 hover:bg-brand-gray-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md"
                >
                  Confirm & Balance Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
