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
  Package,
  Building2,
  TrendingDown,
  Eye,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { mockPurchaseReturns, mockDevices, mockLocations } from '@/lib/mockData';
import type { DeviceCondition, ReturnDispositionType } from '@abutwins/types';

export default function ReturnsPage() {
  const { returns, salesOrders, processReturn } = useAppStore();

  const [activeTab, setActiveTab] = useState<'CUSTOMER_RMA' | 'PURCHASE_RETURNS'>('CUSTOMER_RMA');
  const [purchaseReturnsList, setPurchaseReturnsList] = useState(mockPurchaseReturns);

  // Customer Return Form State
  const [isCreatingCustomerReturn, setIsCreatingCustomerReturn] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState<string>(salesOrders[0]?.id || '');
  const [scannedImei, setScannedImei] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [condition, setCondition] = useState<DeviceCondition>('USED_GOOD');
  const [disposition, setDisposition] = useState<ReturnDispositionType>('REPAIR');
  const [overrideReason, setOverrideReason] = useState('');

  // Purchase Return (Supplier RMA) Modal State
  const [isCreatingPurchaseReturn, setIsCreatingPurchaseReturn] = useState(false);
  const [showPurchaseReturnPreview, setShowPurchaseReturnPreview] = useState(false);
  const [supplierName, setSupplierName] = useState('Global Tech Wholesale FZE (Dubai)');
  const [selectedDeviceIdToReturn, setSelectedDeviceIdToReturn] = useState('');
  const [purchaseReturnReason, setPurchaseReturnReason] = useState<'DEFECTIVE_ON_ARRIVAL' | 'WRONG_SPEC' | 'DAMAGED_IN_TRANSIT'>('DEFECTIVE_ON_ARRIVAL');
  const [purchaseReturnNotes, setPurchaseReturnNotes] = useState('');
  const [resolutionType, setResolutionType] = useState<'CREDIT_NOTE' | 'REFUND' | 'REPLACEMENT'>('CREDIT_NOTE');

  const selectedSale = salesOrders.find((s) => s.id === selectedSaleId);
  const expectedImei = selectedSale?.items[0]?.imei1 || '';
  const isMismatch = scannedImei.trim() !== '' && scannedImei.trim() !== expectedImei;

  const returnableDevices = mockDevices.filter((d) => d.status !== 'SOLD');
  const selectedReturnDevice = returnableDevices.find((d) => d.id === selectedDeviceIdToReturn);

  const handleCreateCustomerReturn = (e: React.FormEvent) => {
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

    setIsCreatingCustomerReturn(false);
    setScannedImei('');
    setReturnReason('');
    setOverrideReason('');
  };

  const handleCommitPurchaseReturn = () => {
    if (!selectedReturnDevice) return;

    const newPR = {
      id: `pr-${Date.now()}`,
      referenceNumber: `PR-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      supplierId: 'sup-001',
      supplierName,
      purchaseOrderId: 'po-001',
      purchaseOrderRef: 'PO-2026-000101',
      locationId: 'loc-lag-wh',
      locationName: 'Lagos Main Warehouse',
      status: 'DISPATCHED',
      items: [
        {
          deviceId: selectedReturnDevice.id,
          productId: selectedReturnDevice.productId,
          productName: selectedReturnDevice.productName,
          imei1: selectedReturnDevice.imei1,
          unitCost: selectedReturnDevice.costPrice,
          returnReason: purchaseReturnReason,
          notes: purchaseReturnNotes,
        },
      ],
      totalUnits: 1,
      totalCostAmount: selectedReturnDevice.costPrice,
      expectedCreditOrRefund: selectedReturnDevice.costPrice,
      resolutionType,
      notes: purchaseReturnNotes,
      dispatchedByUserId: 'usr-admin-01',
      dispatchedByUserName: 'Alhaji Abubakar',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setPurchaseReturnsList([newPR, ...purchaseReturnsList]);
    setShowPurchaseReturnPreview(false);
    setIsCreatingPurchaseReturn(false);
    setSelectedDeviceIdToReturn('');
    setPurchaseReturnNotes('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-brand-blue-dark">Returns, RMA & Supplier Dispatches</h1>
              <p className="text-xs text-brand-gray-500">
                Customer return fraud verification, automated down sales impact, and purchase returns preview.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'CUSTOMER_RMA' ? (
            <button
              onClick={() => setIsCreatingCustomerReturn(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Process Customer Return</span>
            </button>
          ) : (
            <button
              onClick={() => setIsCreatingPurchaseReturn(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Initiate Purchase Return</span>
            </button>
          )}
        </div>
      </div>

      {/* Down Sales Impact Alert Banner */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <TrendingDown className="w-5 h-5 text-amber-700 shrink-0" />
          <div>
            <span className="text-xs font-bold text-amber-900">Automatic Down Sales Calculation Active</span>
            <p className="text-[11px] text-amber-800">
              When customer returns are approved, net daily sales figures are adjusted dynamically without manual spreadsheet recalculations.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-lg border border-rose-200">
          -₦840,000 Today
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-brand-gray-200 pb-2">
        <button
          onClick={() => setActiveTab('CUSTOMER_RMA')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'CUSTOMER_RMA'
              ? 'bg-brand-blue text-white shadow-sm'
              : 'text-brand-charcoal hover:bg-brand-gray-100'
          }`}
        >
          Customer RMA Returns ({returns.length})
        </button>
        <button
          onClick={() => setActiveTab('PURCHASE_RETURNS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'PURCHASE_RETURNS'
              ? 'bg-amber-700 text-white shadow-sm'
              : 'text-brand-charcoal hover:bg-brand-gray-100'
          }`}
        >
          Purchase Returns to Suppliers ({purchaseReturnsList.length})
        </button>
      </div>

      {/* Tab 1: Customer RMA Returns */}
      {activeTab === 'CUSTOMER_RMA' && (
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
                    Original Sale: {ret.salesOrderRef}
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
                      ret.isImeiMismatch ? 'text-red-600 bg-red-100 px-1 rounded' : 'text-emerald-700'
                    }`}
                  >
                    {ret.scannedImei}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-brand-gray-200/60">
                  <span className="text-brand-gray-400">Reason:</span>
                  <span className="text-brand-charcoal italic">{ret.reason}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-bold text-brand-gray-600">
                  Disposition:{' '}
                  <span className="text-brand-blue uppercase">{ret.disposition || 'INSPECTION'}</span>
                </span>
                <span className="text-[10px] font-semibold text-brand-gray-400">
                  {new Date(ret.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Purchase Returns to Suppliers */}
      {activeTab === 'PURCHASE_RETURNS' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {purchaseReturnsList.map((pr) => (
              <div key={pr.id} className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-xs text-amber-800">{pr.referenceNumber}</span>
                    <p className="text-xs font-bold text-brand-charcoal mt-0.5">Supplier: {pr.supplierName}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    {pr.status}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-brand-gray-500">Returned Item:</span>
                    <span className="font-bold text-brand-charcoal">
                      {pr.items[0]?.productName} (IMEI: {pr.items[0]?.imei1})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-brand-gray-500">Unit Purchase Cost:</span>
                    <span className="font-mono font-bold text-brand-charcoal">
                      ₦{pr.totalCostAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-brand-gray-500">RMA Return Reason:</span>
                    <span className="font-semibold text-red-700">
                      {pr.items[0]?.returnReason.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-brand-gray-200">
                    <span className="text-brand-gray-500">Expected Resolution:</span>
                    <span className="font-bold text-emerald-700">
                      {pr.resolutionType} (₦{pr.expectedCreditOrRefund.toLocaleString()})
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customer Return Modal */}
      {isCreatingCustomerReturn && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-brand-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
              <h2 className="text-base font-bold text-brand-blue-dark">Process Customer RMA Return</h2>
              <button onClick={() => setIsCreatingCustomerReturn(false)} className="text-brand-gray-400 font-bold">✕</button>
            </div>

            <form onSubmit={handleCreateCustomerReturn} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Select Original Sales Order *</label>
                <select
                  value={selectedSaleId}
                  onChange={(e) => setSelectedSaleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                >
                  {salesOrders.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.referenceNumber} — {s.customerName} ({s.items[0]?.productName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">
                  Physically Scanned Return IMEI *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Scan or enter returned IMEI"
                  value={scannedImei}
                  onChange={(e) => setScannedImei(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${
                    isMismatch ? 'border-red-500 bg-red-50 text-red-900' : 'border-brand-gray-300'
                  }`}
                />
                {isMismatch && (
                  <p className="text-[11px] text-red-600 font-bold mt-1">
                    ⚠ IMEI MISMATCH: Expected {expectedImei}, but scanned {scannedImei}. Supervisor override required.
                  </p>
                )}
              </div>

              {isMismatch && (
                <div>
                  <label className="block font-bold text-red-700 mb-1">
                    Mandatory Supervisor Override Reason *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Verified customer exchange receipt with store manager approval"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-red-300 bg-red-50"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Return Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Battery health drain / screen flickering"
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-brand-charcoal mb-1">Physical Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                  >
                    <option value="USED_GOOD">Used - Good</option>
                    <option value="USED_EXCELLENT">Used - Excellent</option>
                    <option value="DEFECTIVE">Defective</option>
                    <option value="DAMAGED">Physically Damaged</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-brand-charcoal mb-1">Disposition Action</label>
                  <select
                    value={disposition}
                    onChange={(e) => setDisposition(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                  >
                    <option value="REPAIR">Send to Repair Workshop</option>
                    <option value="RESTOCK">Restock into Inventory</option>
                    <option value="SUPPLIER_RETURN">Return to Supplier (RMA)</option>
                    <option value="REFUND">Process Cash Refund</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-brand-gray-200">
                <button
                  type="button"
                  onClick={() => setIsCreatingCustomerReturn(false)}
                  className="px-4 py-2 rounded-xl text-brand-gray-600 hover:bg-brand-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-blue text-white font-bold shadow-sm"
                >
                  Confirm Customer Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Initiate Purchase Return Modal */}
      {isCreatingPurchaseReturn && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-brand-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
              <h2 className="text-base font-bold text-amber-900">Initiate Supplier Purchase Return (RMA)</h2>
              <button onClick={() => setIsCreatingPurchaseReturn(false)} className="text-brand-gray-400 font-bold">✕</button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Select Supplier *</label>
                <select
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                >
                  <option>Global Tech Wholesale FZE (Dubai)</option>
                  <option>Shenzhen Gadget Hub Ltd</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Select Device to Return to Supplier *</label>
                <select
                  value={selectedDeviceIdToReturn}
                  onChange={(e) => setSelectedDeviceIdToReturn(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                >
                  <option value="">-- Choose device from inventory --</option>
                  {returnableDevices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.productName} (IMEI: {d.imei1}) - Cost: ₦{d.costPrice.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Supplier RMA Reason *</label>
                <select
                  value={purchaseReturnReason}
                  onChange={(e) => setPurchaseReturnReason(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                >
                  <option value="DEFECTIVE_ON_ARRIVAL">Defective on Arrival (DOA)</option>
                  <option value="WRONG_SPEC">Wrong Specifications Delivered</option>
                  <option value="DAMAGED_IN_TRANSIT">Damaged during Overseas Air Freight</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Expected Resolution *</label>
                <select
                  value={resolutionType}
                  onChange={(e) => setResolutionType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 bg-white"
                >
                  <option value="CREDIT_NOTE">Credit Note on Next Shipment</option>
                  <option value="REFUND">Direct Wire Transfer Refund</option>
                  <option value="REPLACEMENT">Exact Device Replacement</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-brand-charcoal mb-1">Technical RMA Notes</label>
                <textarea
                  rows={2}
                  placeholder="Details of hardware diagnostics or unboxing defect..."
                  value={purchaseReturnNotes}
                  onChange={(e) => setPurchaseReturnNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-brand-gray-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-brand-gray-200">
                <button
                  type="button"
                  onClick={() => setIsCreatingPurchaseReturn(false)}
                  className="px-4 py-2 rounded-xl text-brand-gray-600 hover:bg-brand-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedDeviceIdToReturn}
                  onClick={() => setShowPurchaseReturnPreview(true)}
                  className="px-5 py-2 rounded-xl bg-amber-700 text-white font-bold shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Eye className="w-4 h-4" />
                  Preview Purchase Return
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Return Preview Modal */}
      {showPurchaseReturnPreview && selectedReturnDevice && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-brand-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-gray-200 pb-3">
              <h2 className="text-base font-bold text-brand-blue-dark">Supplier Return (RMA) Manifest Preview</h2>
              <button onClick={() => setShowPurchaseReturnPreview(false)} className="text-brand-gray-400 font-bold">✕</button>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-3">
              <div className="flex justify-between">
                <span className="text-brand-gray-500">Supplier:</span>
                <span className="font-bold text-brand-charcoal">{supplierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-500">Target Device:</span>
                <span className="font-bold text-brand-blue-dark">{selectedReturnDevice.productName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-500">IMEI:</span>
                <span className="font-mono font-bold text-brand-blue">{selectedReturnDevice.imei1}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-500">Cost Deduction:</span>
                <span className="font-mono font-bold text-rose-600">
                  - ₦{selectedReturnDevice.costPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-amber-500/20">
                <span className="text-brand-gray-500">Supplier Credit Expected:</span>
                <span className="font-mono font-black text-emerald-800">
                  ₦{selectedReturnDevice.costPrice.toLocaleString()} ({resolutionType})
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPurchaseReturnPreview(false)}
                className="px-4 py-2 rounded-xl text-brand-gray-600 hover:bg-brand-gray-100 text-xs font-semibold"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleCommitPurchaseReturn}
                className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold text-xs shadow-md"
              >
                Confirm Dispatch to Supplier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
