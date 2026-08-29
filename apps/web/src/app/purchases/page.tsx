'use client';
import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';
import { isValidLuhn } from '@abutwins/validation';
import type { PurchaseOrder } from '@abutwins/types';

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'md-chip-gray',
  APPROVED: 'md-chip-blue',
  ORDERED: 'md-chip-amber',
  PARTIALLY_RECEIVED: 'md-chip-amber',
  RECEIVED: 'md-chip-green',
  CANCELLED: 'md-chip-red',
};
const STATUS_ICONS: Record<string, string> = {
  DRAFT: 'edit_note',
  APPROVED: 'thumb_up',
  ORDERED: 'local_shipping',
  PARTIALLY_RECEIVED: 'hourglass_bottom',
  RECEIVED: 'inventory_2',
  CANCELLED: 'cancel',
};

export default function PurchasesPage() {
  const {
    purchaseOrders,
    goodsReceipts,
    suppliers,
    products,
    locations,
    createPurchaseOrder,
    approvePurchaseOrder,
    receivePurchaseOrder,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'ORDERS' | 'RECEIPTS'>('ORDERS');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [destinationLocationId, setDestinationLocationId] = useState(
    locations.find((l) => !l.isVirtual)?.id || ''
  );
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(10);
  const [unitPrice, setUnitPrice] = useState(products[0]?.defaultCostPrice || 0);
  const [notes, setNotes] = useState('');

  const [receiving, setReceiving] = useState<PurchaseOrder | null>(null);
  const [receiveProductId, setReceiveProductId] = useState('');
  const [imeiDraft, setImeiDraft] = useState('');
  const [scannedImeis, setScannedImeis] = useState<string[]>([]);
  const [receiveError, setReceiveError] = useState('');

  const filtered = purchaseOrders.filter((po) => filterStatus === 'ALL' || po.status === filterStatus);

  const submitPo = (e: React.FormEvent) => {
    e.preventDefault();
    const result = createPurchaseOrder({
      supplierId,
      destinationLocationId,
      productId,
      quantity,
      unitPrice,
      notes: notes || undefined,
    });
    if (result.error) {
      setFormError(result.error);
      return;
    }
    setShowForm(false);
    setFormError('');
    setNotes('');
  };

  const openReceive = (po: PurchaseOrder) => {
    setReceiving(po);
    setReceiveProductId(po.items[0]?.productId || '');
    setScannedImeis([]);
    setImeiDraft('');
    setReceiveError('');
  };

  const addImei = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = imeiDraft.trim();
    if (!clean) return;
    if (!isValidLuhn(clean)) {
      setReceiveError(`IMEI ${clean} failed Luhn checksum validation.`);
      return;
    }
    if (!scannedImeis.includes(clean)) setScannedImeis((prev) => [...prev, clean]);
    setImeiDraft('');
  };

  const confirmReceive = () => {
    if (!receiving) return;
    const result = receivePurchaseOrder({
      purchaseOrderId: receiving.id,
      productId: receiveProductId,
      imeis: scannedImeis,
      condition: 'NEW',
    });
    if (!result.success) {
      setReceiveError(result.error || 'Receipt failed.');
      return;
    }
    setReceiving(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              shopping_cart
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Purchase Management</h1>
            <p className="text-xs text-brand-gray-500">Purchase orders, goods receipts & IMEI intake workflow</p>
          </div>
        </div>
        <button onClick={() => setShowForm(true)} className="md-btn-primary">
          <span className="material-symbols-rounded text-lg">add_shopping_cart</span>
          New Purchase Order
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: purchaseOrders.length, icon: 'receipt_long', color: 'blue' },
          {
            label: 'Total Committed',
            value: formatNaira(purchaseOrders.reduce((s, p) => s + p.totalAmount, 0)),
            icon: 'payments',
            color: 'indigo',
          },
          {
            label: 'Pending Receipt',
            value: purchaseOrders.filter((p) => p.status !== 'RECEIVED' && p.status !== 'CANCELLED').length,
            icon: 'hourglass_bottom',
            color: 'amber',
          },
          {
            label: 'Units Expected',
            value: purchaseOrders.reduce((s, p) => s + p.totalExpectedUnits, 0),
            icon: 'inventory_2',
            color: 'green',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                kpi.color === 'blue'
                  ? 'bg-blue-50'
                  : kpi.color === 'indigo'
                  ? 'bg-indigo-50'
                  : kpi.color === 'amber'
                  ? 'bg-amber-50'
                  : 'bg-emerald-50'
              }`}
            >
              <span
                className={`material-symbols-rounded text-lg ${
                  kpi.color === 'blue'
                    ? 'text-blue-600'
                    : kpi.color === 'indigo'
                    ? 'text-indigo-600'
                    : kpi.color === 'amber'
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {kpi.icon}
              </span>
            </div>
            <p className="text-2xl font-bold text-brand-charcoal">{kpi.value}</p>
            <p className="text-xs text-brand-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center bg-brand-gray-100 rounded-xl p-1 gap-1">
          {(['ORDERS', 'RECEIPTS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab ? 'bg-white text-brand-blue shadow-sm' : 'text-brand-gray-500 hover:text-brand-charcoal'
              }`}
            >
              {tab === 'ORDERS' ? 'Purchase Orders' : 'Goods Receipts'}
            </button>
          ))}
        </div>
        {activeTab === 'ORDERS' && (
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="md-input py-1.5 text-xs w-auto min-w-[160px]"
          >
            {['ALL', 'DRAFT', 'APPROVED', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All Statuses' : s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        )}
      </div>

      {activeTab === 'ORDERS' ? (
        <div className="space-y-3 stagger-children">
          {filtered.map((po) => (
            <div key={po.id} className="md-surface p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-md-fade-in">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  po.status === 'RECEIVED' ? 'bg-emerald-50' : po.status === 'CANCELLED' ? 'bg-red-50' : 'bg-indigo-50'
                }`}
              >
                <span
                  className={`material-symbols-rounded text-xl ${
                    po.status === 'RECEIVED'
                      ? 'text-emerald-600'
                      : po.status === 'CANCELLED'
                      ? 'text-red-600'
                      : 'text-indigo-600'
                  }`}
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {STATUS_ICONS[po.status]}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-brand-blue text-sm">{po.referenceNumber}</span>
                  <span className={`md-chip text-[10px] ${STATUS_COLORS[po.status]}`}>{po.status.replace(/_/g, ' ')}</span>
                </div>
                <p className="text-xs font-semibold text-brand-charcoal mt-0.5 truncate">{po.supplierName}</p>
                <p className="text-[11px] text-brand-gray-400 mt-0.5">
                  → {po.destinationLocationName} · {po.totalReceivedUnits}/{po.totalExpectedUnits} units ·{' '}
                  {po.createdAt.slice(0, 10)}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="font-mono font-bold text-brand-charcoal text-sm">{formatNaira(po.totalAmount)}</p>
                <p className="text-[11px] text-brand-gray-400 mt-0.5">
                  {po.status === 'RECEIVED' ? 'Fully received' : 'Awaiting receipt'}
                </p>
                <div className="flex items-center gap-2 mt-2 justify-end">
                  {po.status === 'DRAFT' && (
                    <button onClick={() => approvePurchaseOrder(po.id)} className="md-btn-tonal text-xs py-1 px-3">
                      Approve
                    </button>
                  )}
                  {(po.status === 'APPROVED' || po.status === 'PARTIALLY_RECEIVED' || po.status === 'ORDERED') && (
                    <button onClick={() => openReceive(po)} className="md-btn-primary text-xs py-1.5 px-3">
                      <span className="material-symbols-rounded text-sm">qr_code_scanner</span>
                      Receive Goods
                    </button>
                  )}
                  {po.status === 'RECEIVED' && <span className="text-xs text-emerald-600 font-semibold">✓ Complete</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {goodsReceipts.length === 0 ? (
            <div className="md-surface p-8 text-center text-sm text-brand-gray-500">
              No goods receipts yet. Approve a PO and scan IMEIs to post a GRN.
            </div>
          ) : (
            goodsReceipts.map((grn) => (
              <div key={grn.id} className="md-surface p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono font-bold text-brand-blue text-sm">{grn.referenceNumber}</p>
                  <p className="text-xs text-brand-charcoal mt-0.5">
                    {grn.purchaseOrderRef} · {grn.locationName}
                  </p>
                  <p className="text-[11px] text-brand-gray-400">{grn.receivedByUserName}</p>
                </div>
                <p className="text-sm font-bold">{grn.totalUnitsReceived} units</p>
              </div>
            ))
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={submitPo}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-md-fade-in max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between sticky top-0 bg-white pb-2 border-b border-brand-gray-100">
              <h2 className="text-base font-bold text-brand-charcoal">Create Purchase Order</h2>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-400">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            {formError && <p className="text-xs text-red-600 font-bold">{formError}</p>}
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Supplier *</label>
              <select className="md-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Destination Branch *</label>
              <select className="md-input" value={destinationLocationId} onChange={(e) => setDestinationLocationId(e.target.value)}>
                {locations
                  .filter((l) => !l.isVirtual)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Product *</label>
              <select
                className="md-input"
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  const p = products.find((x) => x.id === e.target.value);
                  if (p) setUnitPrice(p.defaultCostPrice);
                }}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Quantity *</label>
                <input type="number" min={1} className="md-input" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Unit cost (₦) *</label>
                <input type="number" min={0} className="md-input" value={unitPrice} onChange={(e) => setUnitPrice(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Notes / Terms</label>
              <textarea className="md-input resize-none" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">
                Cancel
              </button>
              <button type="submit" className="md-btn-primary text-sm py-2">
                <span className="material-symbols-rounded text-lg">send</span>
                Create PO (Draft)
              </button>
            </div>
          </form>
        </div>
      )}

      {receiving && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-charcoal">Receive {receiving.referenceNumber}</h2>
              <button type="button" onClick={() => setReceiving(null)} className="p-2 rounded-xl hover:bg-brand-gray-100">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            <select className="md-input" value={receiveProductId} onChange={(e) => setReceiveProductId(e.target.value)}>
              {receiving.items.map((item) => (
                <option key={item.productId} value={item.productId}>
                  {item.productName} ({item.receivedQuantity}/{item.expectedQuantity})
                </option>
              ))}
            </select>
            <form onSubmit={addImei} className="flex gap-2">
              <input
                className="md-input font-mono"
                value={imeiDraft}
                onChange={(e) => setImeiDraft(e.target.value)}
                placeholder="Scan IMEI"
              />
              <button type="submit" className="md-btn-primary text-xs px-3">
                Add
              </button>
            </form>
            <div className="max-h-32 overflow-y-auto space-y-1 text-[11px] font-mono">
              {scannedImeis.map((imei) => (
                <div key={imei} className="p-1.5 rounded bg-brand-gray-50 flex justify-between">
                  <span>{imei}</span>
                  <button type="button" onClick={() => setScannedImeis((prev) => prev.filter((x) => x !== imei))} className="text-red-500">
                    ×
                  </button>
                </div>
              ))}
            </div>
            {receiveError && <p className="text-xs text-red-600 font-bold">{receiveError}</p>}
            <button type="button" disabled={scannedImeis.length === 0} onClick={confirmReceive} className="md-btn-primary w-full">
              Post goods receipt ({scannedImeis.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
