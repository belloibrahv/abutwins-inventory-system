'use client';
import React, { useState } from 'react';

const TYPE_COLORS: Record<string, string> = {
  WAREHOUSE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  STORE: 'bg-blue-50 text-blue-700 border-blue-200',
  REPAIR_CENTER: 'bg-amber-50 text-amber-700 border-amber-200',
  VIRTUAL: 'bg-gray-50 text-gray-600 border-gray-200',
};
const TYPE_ICONS: Record<string, string> = {
  WAREHOUSE: 'warehouse', STORE: 'storefront', REPAIR_CENTER: 'build', VIRTUAL: 'cloud',
};

const mockBranches = [
  { id: 'b1', name: 'Lagos Main Warehouse', code: 'LAG-WH', type: 'WAREHOUSE', city: 'Lagos', state: 'Lagos', address: '14 Apapa Road, Apapa, Lagos', manager: 'Alhaji Abubakar Ibrahim', totalStock: 284, stockValue: 326400000, transfers: 48, sales: 0, isActive: true },
  { id: 'b2', name: 'Lagos Ikeja Store', code: 'LAG-IKJ', type: 'STORE', city: 'Ikeja', state: 'Lagos', address: 'Computer Village, Ikeja, Lagos', manager: 'Mrs Chioma Bello', totalStock: 112, stockValue: 134400000, transfers: 22, sales: 189, isActive: true },
  { id: 'b3', name: 'Abuja FCT Branch', code: 'ABJ-FCT', type: 'STORE', city: 'Abuja', state: 'FCT', address: 'Wuse 2 Shopping Complex, Abuja', manager: 'Mr Taiwo Adeyemi', totalStock: 68, stockValue: 81600000, transfers: 14, sales: 98, isActive: true },
  { id: 'b4', name: 'Lagos Repair Workshop', code: 'LAG-REP', type: 'REPAIR_CENTER', city: 'Lagos', state: 'Lagos', address: '7 Eric Moore Road, Surulere, Lagos', manager: 'Engr Seun Okafor', totalStock: 23, stockValue: 0, transfers: 0, sales: 0, isActive: true },
];

export default function BranchesPage() {
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const selectedBranch = mockBranches.find(b => b.id === selected);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>store</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Branch & Location Management</h1>
            <p className="text-xs text-brand-gray-500">Warehouses, stores, repair centers & virtual hubs</p>
          </div>
        </div>
        <button onClick={() => setShowForm(true)} className="md-btn-primary">
          <span className="material-symbols-rounded text-lg">add_location_alt</span>
          Add Branch
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Branches', value: mockBranches.length, icon: 'store', color: 'teal' },
          { label: 'Total Stock Units', value: mockBranches.reduce((s,b)=>s+b.totalStock,0), icon: 'inventory_2', color: 'blue' },
          { label: 'Portfolio Value', value: `₦${(mockBranches.reduce((s,b)=>s+b.stockValue,0)/1e6).toFixed(0)}M`, icon: 'attach_money', color: 'green' },
          { label: 'Total Sales', value: mockBranches.reduce((s,b)=>s+b.sales,0), icon: 'point_of_sale', color: 'indigo' },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color==='teal'?'bg-teal-50':kpi.color==='blue'?'bg-blue-50':kpi.color==='green'?'bg-emerald-50':'bg-indigo-50'}`}>
              <span className={`material-symbols-rounded text-lg ${kpi.color==='teal'?'text-teal-600':kpi.color==='blue'?'text-blue-600':kpi.color==='green'?'text-emerald-600':'text-indigo-600'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{kpi.icon}</span>
            </div>
            <p className="text-2xl font-bold text-brand-charcoal">{kpi.value}</p>
            <p className="text-xs text-brand-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Branch Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
        {mockBranches.map((branch) => (
          <button
            key={branch.id}
            onClick={() => setSelected(selected === branch.id ? null : branch.id)}
            className={`md-surface p-5 text-left space-y-4 transition-all animate-md-fade-in ${selected === branch.id ? 'ring-2 ring-brand-blue shadow-md' : 'hover:elevation-3'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${TYPE_COLORS[branch.type]}`}>
                  <span className="material-symbols-rounded text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>{TYPE_ICONS[branch.type]}</span>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-brand-charcoal text-sm truncate">{branch.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-brand-blue bg-brand-blue/8 px-1.5 py-0.5 rounded">{branch.code}</span>
                    <span className={`md-chip text-[10px] border ${TYPE_COLORS[branch.type]}`}>{branch.type.replace(/_/g,' ')}</span>
                  </div>
                </div>
              </div>
              <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${branch.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-brand-gray-300'}`} />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Stock Units', value: branch.totalStock, icon: 'inventory_2' },
                { label: 'Transfers', value: branch.transfers, icon: 'swap_horiz' },
                { label: 'Sales', value: branch.sales || '—', icon: 'point_of_sale' },
              ].map((stat) => (
                <div key={stat.label} className="p-2 rounded-xl bg-brand-gray-50">
                  <span className="material-symbols-rounded text-brand-gray-400 text-base block mb-1">{stat.icon}</span>
                  <p className="text-base font-bold text-brand-charcoal">{stat.value}</p>
                  <p className="text-[10px] text-brand-gray-400">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="text-[11px] text-brand-gray-400 space-y-0.5">
              <p>👤 Manager: <span className="text-brand-charcoal font-medium">{branch.manager}</span></p>
              <p>📍 {branch.address}</p>
              {branch.stockValue > 0 && <p>💰 Value: <span className="font-mono font-bold text-brand-charcoal">₦{branch.stockValue.toLocaleString()}</span></p>}
            </div>
          </button>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-charcoal">Add New Branch</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100"><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Branch Name *', type: 'text' }, { label: 'Branch Code *', type: 'text' },
                { label: 'Type *', type: 'select', options: ['STORE','WAREHOUSE','REPAIR_CENTER','VIRTUAL'] },
                { label: 'Manager', type: 'text' }, { label: 'City *', type: 'text' },
                { label: 'Address', type: 'text' },
              ].map((f) => (
                <div key={f.label}>
                  <label className="block text-xs font-semibold text-brand-gray-600 mb-1">{f.label}</label>
                  {f.type === 'select'
                    ? <select className="md-input">{f.options?.map(o => <option key={o}>{o}</option>)}</select>
                    : <input type={f.type} className="md-input" />}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">Cancel</button>
              <button className="md-btn-primary text-sm py-2"><span className="material-symbols-rounded text-lg">check</span>Create Branch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
