'use client';
import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { formatNaira } from '@/lib/format';

export default function SuppliersPage() {
  const { suppliers, addSupplier } = useAppStore();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
  });

  const filtered = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.contactPerson || '').toLowerCase().includes(search.toLowerCase())
  );

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Company name and phone are required.');
      return;
    }
    addSupplier({
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim() || undefined,
      email: form.email.trim() || undefined,
      phone: form.phone.trim(),
      address: form.address.trim() || undefined,
    });
    setForm({ name: '', contactPerson: '', email: '', phone: '', address: '' });
    setError('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>local_shipping</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Supplier Management</h1>
            <p className="text-xs text-brand-gray-500">Purchase relationships, ledgers & outbound RMA tracking</p>
          </div>
        </div>
        <button onClick={() => { setShowForm(true); setError(''); }} className="md-btn-primary">
          <span className="material-symbols-rounded text-lg">add_business</span>
          Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        {[
          { label: 'Active Suppliers', value: suppliers.filter((s) => s.status === 'ACTIVE').length.toString(), icon: 'store', color: 'blue' },
          { label: 'Total Purchased', value: formatNaira(suppliers.reduce((sum, x) => sum + (x.totalValue || 0), 0)), icon: 'payments', color: 'green' },
          { label: 'Outstanding Payables', value: formatNaira(suppliers.reduce((sum, x) => sum + (x.outstanding || 0), 0)), icon: 'account_balance', color: 'red' },
          { label: 'Total Orders', value: suppliers.reduce((sum, x) => sum + (x.totalOrders || 0), 0).toString(), icon: 'receipt_long', color: 'amber' },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4 animate-md-fade-in">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color==='blue'?'bg-blue-50':kpi.color==='green'?'bg-emerald-50':kpi.color==='red'?'bg-red-50':'bg-amber-50'}`}>
              <span className={`material-symbols-rounded text-lg ${kpi.color==='blue'?'text-blue-600':kpi.color==='green'?'text-emerald-600':kpi.color==='red'?'text-red-600':'text-amber-600'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{kpi.icon}</span>
            </div>
            <p className="text-2xl font-bold text-brand-charcoal">{kpi.value}</p>
            <p className="text-xs text-brand-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="relative">
        <span className="material-symbols-rounded absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gray-400 text-lg">search</span>
        <input type="text" placeholder="Search supplier or contact person…" value={search} onChange={(e) => setSearch(e.target.value)} className="md-input pl-10" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger-children">
        {filtered.map((sup) => (
          <div key={sup.id} className="md-surface p-5 space-y-4 animate-md-fade-in">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <span className="material-symbols-rounded text-amber-700 text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>business</span>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-brand-charcoal text-sm truncate">{sup.name}</p>
                  <p className="text-xs text-brand-gray-400 truncate">{sup.contactPerson}</p>
                </div>
              </div>
              <span className={`md-chip text-[10px] shrink-0 ${sup.status === 'ACTIVE' ? 'md-chip-green' : 'md-chip-gray'}`}>{sup.status}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-brand-gray-50 space-y-1">
                <p className="text-brand-gray-400 font-medium">Total Purchased</p>
                <p className="font-mono font-bold text-brand-charcoal">{formatNaira(sup.totalValue || 0)}</p>
                <p className="text-brand-gray-400">{sup.totalOrders || 0} orders</p>
              </div>
              <div className="p-3 rounded-xl bg-brand-gray-50 space-y-1">
                <p className="text-brand-gray-400 font-medium">Outstanding</p>
                <p className={`font-mono font-bold ${(sup.outstanding || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {(sup.outstanding || 0) > 0 ? formatNaira(sup.outstanding || 0) : 'Cleared'}
                </p>
                <p className="text-brand-gray-400 truncate">{sup.phone}</p>
              </div>
            </div>

            <p className="text-[11px] text-brand-gray-400 truncate">{sup.address}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-charcoal">Add New Supplier</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-400">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
            <div className="space-y-3">
              {[
                { label: 'Company Name *', field: 'name' },
                { label: 'Contact Person', field: 'contactPerson' },
                { label: 'Email', field: 'email' },
                { label: 'Phone *', field: 'phone' },
                { label: 'Address', field: 'address' },
              ].map((item) => (
                <div key={item.field}>
                  <label className="block text-xs font-semibold text-brand-gray-600 mb-1">{item.label}</label>
                  <input
                    type="text"
                    className="md-input"
                    value={(form as Record<string, string>)[item.field]}
                    onChange={(e) => setForm({ ...form, [item.field]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">Cancel</button>
              <button onClick={save} className="md-btn-primary text-sm py-2">
                <span className="material-symbols-rounded text-lg">check</span>
                Save Supplier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
