'use client';
import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';
import type { LocationType } from '@abutwins/types';

const TYPE_COLORS: Record<string, string> = {
  WAREHOUSE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  STORE: 'bg-blue-50 text-blue-700 border-blue-200',
  REPAIR_CENTER: 'bg-amber-50 text-amber-700 border-amber-200',
  RETURNS_CENTER: 'bg-rose-50 text-rose-700 border-rose-200',
  TRANSIT_HUB: 'bg-sky-50 text-sky-700 border-sky-200',
  OFFICE: 'bg-slate-50 text-slate-700 border-slate-200',
  VIRTUAL: 'bg-gray-50 text-gray-600 border-gray-200',
};
const TYPE_ICONS: Record<string, string> = {
  WAREHOUSE: 'warehouse',
  STORE: 'storefront',
  REPAIR_CENTER: 'build',
  RETURNS_CENTER: 'assignment_return',
  TRANSIT_HUB: 'local_shipping',
  OFFICE: 'apartment',
  VIRTUAL: 'cloud',
};

export default function BranchesPage() {
  const { locations, devices, transfers, salesOrders, addLocation } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [type, setType] = useState<LocationType>('STORE');
  const [managerName, setManagerName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');

  const physical = locations.filter((l) => !l.isVirtual);
  const selectedBranch = locations.find((b) => b.id === selected);

  const statsFor = (id: string) => {
    const locDevices = devices.filter((d) => d.currentLocationId === id);
    return {
      totalStock: locDevices.filter((d) => d.status !== 'SOLD' && d.status !== 'WRITTEN_OFF').length,
      stockValue: locDevices.reduce((s, d) => s + d.costPrice, 0),
      transfers: transfers.filter((t) => t.fromLocationId === id || t.toLocationId === id).length,
      sales: salesOrders.filter((s) => s.locationId === id).length,
    };
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim() || !city.trim()) return;
    addLocation({ name: name.trim(), code: code.trim().toUpperCase(), type, city: city.trim(), address, managerName });
    setShowForm(false);
    setName('');
    setCode('');
    setManagerName('');
    setCity('');
    setAddress('');
  };

  const totalStock = physical.reduce((s, b) => s + statsFor(b.id).totalStock, 0);
  const totalValue = physical.reduce((s, b) => s + statsFor(b.id).stockValue, 0);
  const totalSales = physical.reduce((s, b) => s + statsFor(b.id).sales, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              store
            </span>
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Branches', value: physical.length, icon: 'store', color: 'teal' },
          { label: 'Total Stock Units', value: totalStock, icon: 'inventory_2', color: 'blue' },
          { label: 'Portfolio Value', value: formatNaira(totalValue), icon: 'attach_money', color: 'green' },
          { label: 'Total Sales', value: totalSales, icon: 'point_of_sale', color: 'indigo' },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
                kpi.color === 'teal' ? 'bg-teal-50' : kpi.color === 'blue' ? 'bg-blue-50' : kpi.color === 'green' ? 'bg-emerald-50' : 'bg-indigo-50'
              }`}
            >
              <span
                className={`material-symbols-rounded text-lg ${
                  kpi.color === 'teal'
                    ? 'text-teal-600'
                    : kpi.color === 'blue'
                    ? 'text-blue-600'
                    : kpi.color === 'green'
                    ? 'text-emerald-600'
                    : 'text-indigo-600'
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
        {physical.map((branch) => {
          const stats = statsFor(branch.id);
          return (
            <button
              key={branch.id}
              onClick={() => setSelected(selected === branch.id ? null : branch.id)}
              className={`md-surface p-5 text-left space-y-4 transition-all animate-md-fade-in ${selected === branch.id ? 'ring-2 ring-brand-blue shadow-md' : 'hover:elevation-3'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${TYPE_COLORS[branch.type] || TYPE_COLORS.STORE}`}>
                    <span className="material-symbols-rounded text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {TYPE_ICONS[branch.type] || 'store'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-brand-charcoal text-sm truncate">{branch.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="font-mono text-[10px] font-bold text-brand-blue bg-brand-blue/8 px-1.5 py-0.5 rounded">{branch.code}</span>
                      <span className={`md-chip text-[10px] border ${TYPE_COLORS[branch.type] || TYPE_COLORS.STORE}`}>
                        {branch.type.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 bg-emerald-500 animate-pulse" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Stock Units', value: stats.totalStock, icon: 'inventory_2' },
                  { label: 'Transfers', value: stats.transfers, icon: 'swap_horiz' },
                  { label: 'Sales', value: stats.sales || '—', icon: 'point_of_sale' },
                ].map((stat) => (
                  <div key={stat.label} className="p-2 rounded-xl bg-brand-gray-50">
                    <span className="material-symbols-rounded text-brand-gray-400 text-base block mb-1">{stat.icon}</span>
                    <p className="text-base font-bold text-brand-charcoal">{stat.value}</p>
                    <p className="text-[10px] text-brand-gray-400">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-brand-gray-400 space-y-0.5">
                <p>
                  👤 Manager: <span className="text-brand-charcoal font-medium">{branch.managerName || 'Unassigned'}</span>
                </p>
                <p>📍 {branch.address || `${branch.city}, ${branch.state}`}</p>
                {stats.stockValue > 0 && (
                  <p>
                    💰 Value: <span className="font-mono font-bold text-brand-charcoal">{formatNaira(stats.stockValue)}</span>
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selectedBranch && (
        <div className="md-surface p-4 text-xs text-brand-gray-600">
          Selected: <strong>{selectedBranch.name}</strong> ({selectedBranch.code})
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-charcoal">Add New Branch</h2>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Branch Name *</label>
              <input required className="md-input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Branch Code *</label>
              <input required className="md-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. PHC-ST" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Type *</label>
              <select className="md-input" value={type} onChange={(e) => setType(e.target.value as LocationType)}>
                {['STORE', 'WAREHOUSE', 'REPAIR_CENTER', 'VIRTUAL'].map((o) => (
                  <option key={o} value={o}>
                    {o.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Manager</label>
              <input className="md-input" value={managerName} onChange={(e) => setManagerName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">City *</label>
              <input required className="md-input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Address</label>
              <input className="md-input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">
                Cancel
              </button>
              <button type="submit" className="md-btn-primary text-sm py-2">
                <span className="material-symbols-rounded text-lg">check</span>
                Create Branch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
