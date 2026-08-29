'use client';
import React, { useState } from 'react';

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'md-chip-gray', APPROVED: 'md-chip-blue', ORDERED: 'md-chip-amber',
  PARTIALLY_RECEIVED: 'md-chip-amber', RECEIVED: 'md-chip-green', CANCELLED: 'md-chip-red',
};
const STATUS_ICONS: Record<string, string> = {
  DRAFT: 'edit_note', APPROVED: 'thumb_up', ORDERED: 'local_shipping',
  PARTIALLY_RECEIVED: 'hourglass_bottom', RECEIVED: 'inventory_2', CANCELLED: 'cancel',
};

const mockPOs = [
  { id: 'po1', referenceNumber: 'PO-2026-000101', supplier: 'Global Tech Wholesale FZE', destination: 'Lagos Main Warehouse', status: 'RECEIVED', items: 24, totalAmount: 28800000, createdAt: '2026-08-10', receivedAt: '2026-08-15' },
  { id: 'po2', referenceNumber: 'PO-2026-000102', supplier: 'Shenzhen Gadget Hub Ltd', destination: 'Lagos Main Warehouse', status: 'PARTIALLY_RECEIVED', items: 50, totalAmount: 55000000, createdAt: '2026-08-18', receivedAt: null },
  { id: 'po3', referenceNumber: 'PO-2026-000103', supplier: 'Lagos Electronics Depot', destination: 'Abuja Branch', status: 'APPROVED', items: 12, totalAmount: 9600000, createdAt: '2026-08-22', receivedAt: null },
  { id: 'po4', referenceNumber: 'PO-2026-000104', supplier: 'Global Tech Wholesale FZE', destination: 'Lagos Main Warehouse', status: 'DRAFT', items: 30, totalAmount: 39000000, createdAt: '2026-08-27', receivedAt: null },
];

export default function PurchasesPage() {
  const [activeTab, setActiveTab] = useState<'ORDERS' | 'RECEIPTS'>('ORDERS');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [showForm, setShowForm] = useState(false);

  const filtered = mockPOs.filter(po => filterStatus === 'ALL' || po.status === filterStatus);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>shopping_cart</span>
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

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: mockPOs.length, icon: 'receipt_long', color: 'blue' },
          { label: 'Total Committed', value: `₦${(mockPOs.reduce((s,p)=>s+p.totalAmount,0)/1e6).toFixed(0)}M`, icon: 'payments', color: 'indigo' },
          { label: 'Pending Receipt', value: mockPOs.filter(p=>p.status!=='RECEIVED'&&p.status!=='CANCELLED').length, icon: 'hourglass_bottom', color: 'amber' },
          { label: 'Units Expected', value: mockPOs.reduce((s,p)=>s+p.items,0), icon: 'inventory_2', color: 'green' },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color==='blue'?'bg-blue-50':kpi.color==='indigo'?'bg-indigo-50':kpi.color==='amber'?'bg-amber-50':'bg-emerald-50'}`}>
              <span className={`material-symbols-rounded text-lg ${kpi.color==='blue'?'text-blue-600':kpi.color==='indigo'?'text-indigo-600':kpi.color==='amber'?'text-amber-600':'text-emerald-600'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{kpi.icon}</span>
            </div>
            <p className="text-2xl font-bold text-brand-charcoal">{kpi.value}</p>
            <p className="text-xs text-brand-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs + Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex items-center bg-brand-gray-100 rounded-xl p-1 gap-1">
          {(['ORDERS', 'RECEIPTS'] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab===tab?'bg-white text-brand-blue shadow-sm':'text-brand-gray-500 hover:text-brand-charcoal'}`}>
              {tab === 'ORDERS' ? 'Purchase Orders' : 'Goods Receipts'}
            </button>
          ))}
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="md-input py-1.5 text-xs w-auto min-w-[160px]">
          {['ALL','DRAFT','APPROVED','ORDERED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED'].map(s => (
            <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s.replace(/_/g,' ')}</option>
          ))}
        </select>
      </div>

      {/* PO List */}
      <div className="space-y-3 stagger-children">
        {filtered.map((po) => (
          <div key={po.id} className="md-surface p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-md-fade-in">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${po.status==='RECEIVED'?'bg-emerald-50':po.status==='CANCELLED'?'bg-red-50':'bg-indigo-50'}`}>
              <span className={`material-symbols-rounded text-xl ${po.status==='RECEIVED'?'text-emerald-600':po.status==='CANCELLED'?'text-red-600':'text-indigo-600'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{STATUS_ICONS[po.status]}</span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-brand-blue text-sm">{po.referenceNumber}</span>
                <span className={`md-chip text-[10px] ${STATUS_COLORS[po.status]}`}>{po.status.replace(/_/g,' ')}</span>
              </div>
              <p className="text-xs font-semibold text-brand-charcoal mt-0.5 truncate">{po.supplier}</p>
              <p className="text-[11px] text-brand-gray-400 mt-0.5">→ {po.destination} · {po.items} units · {po.createdAt}</p>
            </div>

            <div className="text-right shrink-0">
              <p className="font-mono font-bold text-brand-charcoal text-sm">₦{po.totalAmount.toLocaleString()}</p>
              <p className="text-[11px] text-brand-gray-400 mt-0.5">{po.receivedAt ? `Received ${po.receivedAt}` : 'Awaiting receipt'}</p>
              <div className="flex items-center gap-2 mt-2 justify-end">
                {po.status === 'DRAFT' && <button className="md-btn-tonal text-xs py-1 px-3">Approve</button>}
                {(po.status === 'APPROVED' || po.status === 'PARTIALLY_RECEIVED') && (
                  <button className="md-btn-primary text-xs py-1.5 px-3">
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

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-md-fade-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between sticky top-0 bg-white pb-2 border-b border-brand-gray-100">
              <h2 className="text-base font-bold text-brand-charcoal">Create Purchase Order</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-400">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Supplier *', type: 'select', options: ['Global Tech Wholesale FZE', 'Shenzhen Gadget Hub Ltd', 'Lagos Electronics Depot'] },
                { label: 'Destination Branch *', type: 'select', options: ['Lagos Main Warehouse', 'Lagos Ikeja Store', 'Abuja Branch'] },
                { label: 'Expected Delivery Date', type: 'date' },
                { label: 'Notes / Terms', type: 'textarea' },
              ].map((f) => (
                <div key={f.label}>
                  <label className="block text-xs font-semibold text-brand-gray-600 mb-1">{f.label}</label>
                  {f.type === 'select' ? (
                    <select className="md-input">{f.options?.map(o => <option key={o}>{o}</option>)}</select>
                  ) : f.type === 'textarea' ? (
                    <textarea className="md-input resize-none" rows={2} />
                  ) : (
                    <input type={f.type} className="md-input" />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">Cancel</button>
              <button className="md-btn-primary text-sm py-2">
                <span className="material-symbols-rounded text-lg">send</span>
                Create PO (Draft)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
