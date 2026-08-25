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
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

export default function InventoryPage() {
  const { products, devices, currentLocationId, locations } = useAppStore();
  const [activeTab, setActiveTab] = useState<'balances' | 'counts'>('balances');

  // Stock count state
  const [isCounting, setIsCounting] = useState(false);
  const [countInputImei, setCountInputImei] = useState('');
  const [countedImeis, setCountedImeis] = useState<string[]>([]);
  const [isCountCompleted, setIsCountCompleted] = useState(false);

  const currentLocation = locations.find((l) => l.id === currentLocationId);

  // Filter devices in current location
  const locationDevices = devices.filter((d) => d.currentLocationId === currentLocationId);
  const expectedImeis = locationDevices.map((d) => d.imei1);

  // Group by product
  const productBalances = products.map((prod) => {
    const matching = locationDevices.filter((d) => d.productId === prod.id);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Inventory Ledger & Physical Stock Audit
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Active stock balances, serial valuation, and cycle count variance reconciliation.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-brand-gray-200/70 p-1 rounded-xl gap-1 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('balances')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'balances' ? 'bg-white text-brand-blue shadow-xs' : 'text-brand-gray-600 hover:text-brand-charcoal'
            }`}
          >
            Balances by Model
          </button>
          <button
            onClick={() => setActiveTab('counts')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'counts' ? 'bg-white text-brand-blue shadow-xs' : 'text-brand-gray-600 hover:text-brand-charcoal'
            }`}
          >
            Physical Count Cycle
          </button>
        </div>
      </div>

      {activeTab === 'balances' ? (
        <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
          <div className="p-4 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
            <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
              {currentLocation?.name} Stock Matrix
            </span>
            <span className="text-xs font-bold text-brand-gray-500">
              Total Units: {locationDevices.length}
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
      ) : (
        /* Physical Count Cycle View */
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                  Cycle Stock Audit — {currentLocation?.name}
                </h2>
                <p className="text-xs text-brand-gray-500 mt-0.5">
                  Freeze inventory state and scan all physical devices to detect missing or misplaced IMEIs.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-brand-gray-500 font-medium">
                  Expected: <strong>{expectedImeis.length} units</strong>
                </span>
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

          {/* Variance Report Section */}
          {isCountCompleted && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-in fade-in">
              {/* Card 1: Counted */}
              <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
                <span className="text-xs font-bold text-brand-blue uppercase tracking-wider">
                  Total Counted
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
          )}
        </div>
      )}
    </div>
  );
}
