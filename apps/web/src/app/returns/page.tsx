'use client';

import React, { useState } from 'react';
import {
  RotateCcw,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ScanLine,
  Plus,
  Wrench,
  PackageCheck,
  X,
  FileCheck,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { DeviceCondition, ReturnDispositionType } from '@abutwins/types';

export default function ReturnsPage() {
  const { returns, salesOrders, processReturn } = useAppStore();

  const [isCreating, setIsCreating] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState<string>(salesOrders[0]?.id || '');
  const [scannedImei, setScannedImei] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [condition, setCondition] = useState<DeviceCondition>('USED_GOOD');
  const [disposition, setDisposition] = useState<ReturnDispositionType>('REPAIR');
  const [overrideReason, setOverrideReason] = useState('');

  const selectedSale = salesOrders.find((s) => s.id === selectedSaleId);
  const expectedImei = selectedSale?.items[0]?.imei1 || '';
  const isMismatch = scannedImei.trim() !== '' && scannedImei.trim() !== expectedImei;

  const handleCreateReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale || !scannedImei || !returnReason) return;

    if (isMismatch && !overrideReason.trim()) {
      alert('A supervisor override reason is strictly required when there is an IMEI mismatch!');
      return;
    }

    processReturn({
      salesOrderId: selectedSale.id,
      salesOrderRef: selectedSale.referenceNumber,
      customerId: selectedSale.customerId,
      customerName: selectedSale.customerName,
      deviceId: selectedSale.items[0]?.deviceId || 'dev-001',
      productId: selectedSale.items[0]?.productId || 'prod-ip14',
      productName: selectedSale.items[0]?.productName || 'Device',
      expectedImei,
      scannedImei: scannedImei.trim(),
      reason: returnReason,
      condition,
      disposition,
      overrideReason: isMismatch ? overrideReason : undefined,
    });

    setIsCreating(false);
    setScannedImei('');
    setReturnReason('');
    setOverrideReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Customer Returns & RMA Fraud Defense
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Compare returned physical IMEIs against original sales orders to prevent device swapping.
          </p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold transition-all shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Process New Return RMA</span>
        </button>
      </div>

      {/* Returns List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {returns.map((ret) => (
          <div
            key={ret.id}
            className="bg-white rounded-2xl border border-brand-gray-200 shadow-card p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono font-bold text-xs text-brand-blue">
                  {ret.referenceNumber}
                </span>
                <p className="text-xs font-bold text-brand-charcoal mt-0.5">
                  Sale: {ret.salesOrderRef}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  ret.isImeiMismatch
                    ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {ret.isImeiMismatch ? 'FRAUD ALERT: MISMATCH' : 'IMEI MATCHED ✓'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Customer:</span>
                <span className="font-bold text-brand-charcoal">{ret.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Expected IMEI:</span>
                <span className="font-mono font-bold text-brand-blue">{ret.expectedImei}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Scanned Returned IMEI:</span>
                <span
                  className={`font-mono font-bold ${
                    ret.isImeiMismatch ? 'text-red-600' : 'text-brand-blue'
                  }`}
                >
                  {ret.scannedImei}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-400">Disposition:</span>
                <span className="font-bold text-brand-olive-dark">{ret.disposition || 'REPAIR'}</span>
              </div>
            </div>

            <div className="text-xs">
              <span className="text-brand-gray-400">Reason:</span>
              <p className="font-medium text-brand-charcoal mt-0.5 italic">
                &ldquo;{ret.reason}&rdquo;
              </p>
            </div>

            {ret.overrideReason && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                <strong>Supervisor Override:</strong> {ret.overrideReason}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Process Return Modal */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-brand-gray-100 flex items-center justify-between bg-brand-cream/30">
              <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                Process RMA Return & Verification
              </h2>
              <button
                onClick={() => setIsCreating(false)}
                className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReturn} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Select Original Sales Order *
                </label>
                <select
                  value={selectedSaleId}
                  onChange={(e) => setSelectedSaleId(e.target.value)}
                  className="w-full p-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
                >
                  {salesOrders.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.referenceNumber} — {s.customerName} ({s.items[0]?.productName})
                    </option>
                  ))}
                </select>
              </div>

              {selectedSale && (
                <div className="p-3 rounded-xl bg-brand-blue/5 border border-brand-blue/15 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-brand-gray-500">Expected Original IMEI:</span>
                    <span className="font-mono font-bold text-brand-blue">{expectedImei}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brand-gray-500">Product:</span>
                    <span className="font-bold text-brand-charcoal">
                      {selectedSale.items[0]?.productName}
                    </span>
                  </div>
                </div>
              )}

              {/* Scanned Return IMEI */}
              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Scan Physical Returned Device IMEI *
                </label>
                <input
                  type="text"
                  required
                  value={scannedImei}
                  onChange={(e) => setScannedImei(e.target.value)}
                  placeholder="Scan IMEI on back or SIM tray..."
                  className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-300 font-mono text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
                />
              </div>

              {/* Fraud Warning If Mismatch */}
              {isMismatch && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                    <span>FRAUD WARNING: RETURN DEVICE MISMATCH</span>
                  </div>
                  <p className="text-xs text-red-800">
                    The scanned IMEI (<strong>{scannedImei}</strong>) does NOT match the device originally sold on this invoice (<strong>{expectedImei}</strong>).
                  </p>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-red-800 mt-2 mb-1">
                      Audited Supervisor Override Reason *
                    </label>
                    <textarea
                      required
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Explain why this mismatched device is authorized for return (e.g. verified swapped replacement by manufacturer)..."
                      rows={2}
                      className="w-full p-2 bg-white rounded-lg border border-red-300 text-xs text-brand-charcoal focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">
                    Returned Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as any)}
                    className="w-full p-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal"
                  >
                    <option value="USED_EXCELLENT">Used Excellent</option>
                    <option value="USED_GOOD">Used Good</option>
                    <option value="DEFECTIVE">Defective / Faulty</option>
                    <option value="DAMAGED">Physically Damaged</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">
                    Disposition
                  </label>
                  <select
                    value={disposition}
                    onChange={(e) => setDisposition(e.target.value as any)}
                    className="w-full p-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal"
                  >
                    <option value="REPAIR">Send to Repair Workshop</option>
                    <option value="RESTOCK">Restock into Inventory</option>
                    <option value="REFUND">Process Refund</option>
                    <option value="SUPPLIER_RETURN">Return to Supplier</option>
                    <option value="WRITE_OFF">Write-Off (Scrap)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Customer Reason for Return *
                </label>
                <textarea
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="e.g. Battery heating up, screen flicker under load..."
                  rows={2}
                  className="w-full p-3 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs text-brand-charcoal focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl bg-brand-gray-100 text-brand-charcoal text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold shadow-sm"
                >
                  Log Return RMA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
