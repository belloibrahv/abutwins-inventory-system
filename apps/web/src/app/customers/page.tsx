'use client';
import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';

const mockCustomers = [
  { id: 'c1', name: 'Alhaji Musa Bello', phone: '0803-456-7890', email: 'musa@email.com', address: 'Ikeja, Lagos', totalPurchases: 4280000, outstanding: 840000, creditLimit: 2000000, status: 'ACTIVE' },
  { id: 'c2', name: 'Mrs Chioma Okafor', phone: '0812-234-5678', email: 'chioma@email.com', address: 'Victoria Island, Lagos', totalPurchases: 1950000, outstanding: 0, creditLimit: 500000, status: 'ACTIVE' },
  { id: 'c3', name: 'Mr Emeka Nwachukwu', phone: '0701-876-5432', email: null, address: 'Surulere, Lagos', totalPurchases: 750000, outstanding: 200000, creditLimit: 500000, status: 'ACTIVE' },
  { id: 'c4', name: 'Hajiya Fatima Sule', phone: '0905-543-2109', email: 'fatima@email.com', address: 'Kano, Kano State', totalPurchases: 5600000, outstanding: 1200000, creditLimit: 3000000, status: 'ACTIVE' },
];

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });

  const filtered = mockCustomers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  const totalOutstanding = mockCustomers.reduce((s, c) => s + c.outstanding, 0);
  const totalRevenue = mockCustomers.reduce((s, c) => s + c.totalPurchases, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>people</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Customer Management</h1>
            <p className="text-xs text-brand-gray-500">Profiles, ledgers, credit limits & outstanding balances</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="md-btn-primary"
        >
          <span className="material-symbols-rounded text-lg">person_add</span>
          Add Customer
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        {[
          { label: 'Total Customers', value: mockCustomers.length.toString(), icon: 'groups', color: 'blue' },
          { label: 'Total Revenue', value: `₦${(totalRevenue / 1e6).toFixed(1)}M`, icon: 'payments', color: 'green' },
          { label: 'Outstanding Debts', value: `₦${(totalOutstanding / 1e6).toFixed(1)}M`, icon: 'account_balance', color: 'red' },
          { label: 'Active on Credit', value: mockCustomers.filter(c => c.outstanding > 0).length.toString(), icon: 'credit_card', color: 'amber' },
        ].map((kpi) => (
          <div key={kpi.label} className="md-surface p-4 animate-md-fade-in">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${
              kpi.color === 'blue' ? 'bg-blue-50' : kpi.color === 'green' ? 'bg-emerald-50' : kpi.color === 'red' ? 'bg-red-50' : 'bg-amber-50'
            }`}>
              <span className={`material-symbols-rounded text-lg ${
                kpi.color === 'blue' ? 'text-blue-600' : kpi.color === 'green' ? 'text-emerald-600' : kpi.color === 'red' ? 'text-red-600' : 'text-amber-600'
              }`} style={{ fontVariationSettings: "'FILL' 1" }}>{kpi.icon}</span>
            </div>
            <p className="text-2xl font-bold text-brand-charcoal">{kpi.value}</p>
            <p className="text-xs text-brand-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <span className="material-symbols-rounded absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gray-400 text-lg">search</span>
        <input
          type="text"
          placeholder="Search by name or phone number…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="md-input pl-10"
        />
      </div>

      {/* Customer Table */}
      <div className="md-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-brand-gray-50 border-b border-brand-gray-200">
                {['Customer', 'Contact', 'Total Purchases', 'Outstanding', 'Credit Limit', 'Status', ''].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-bold text-brand-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-gray-100">
              {filtered.map((customer) => (
                <tr key={customer.id} className="hover:bg-brand-gray-50/50 transition-colors group">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-brand-blue/10 flex items-center justify-center shrink-0">
                        <span className="text-sm font-bold text-brand-blue">{customer.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="font-semibold text-brand-charcoal text-sm">{customer.name}</p>
                        <p className="text-xs text-brand-gray-400">{customer.address}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs text-brand-charcoal">{customer.phone}</p>
                    <p className="text-xs text-brand-gray-400">{customer.email || '—'}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-sm font-mono font-semibold text-brand-charcoal">₦{customer.totalPurchases.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-sm font-mono font-bold ${customer.outstanding > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {customer.outstanding > 0 ? `₦${customer.outstanding.toLocaleString()}` : 'Nil'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="text-xs text-brand-gray-600 font-mono">₦{customer.creditLimit.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="md-chip md-chip-green text-[10px]">{customer.status}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <button className="md-btn-tonal text-xs py-1.5 px-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="material-symbols-rounded text-sm">open_in_new</span>
                      Ledger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in" style={{ boxShadow: 'var(--md-elevation-5)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-brand-charcoal">Add New Customer</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-400">
                <span className="material-symbols-rounded">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Full Name *', field: 'name', type: 'text', placeholder: 'e.g. Alhaji Ibrahim Abubakar' },
                { label: 'Phone Number *', field: 'phone', type: 'tel', placeholder: '080x-xxx-xxxx' },
                { label: 'Email Address', field: 'email', type: 'email', placeholder: 'optional' },
                { label: 'Address', field: 'address', type: 'text', placeholder: 'City, State' },
              ].map((f) => (
                <div key={f.field}>
                  <label className="block text-xs font-semibold text-brand-gray-600 mb-1">{f.label}</label>
                  <input
                    type={f.type}
                    placeholder={f.placeholder}
                    value={(form as any)[f.field]}
                    onChange={(e) => setForm({ ...form, [f.field]: e.target.value })}
                    className="md-input"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">Cancel</button>
              <button className="md-btn-primary text-sm py-2">
                <span className="material-symbols-rounded text-lg">check</span>
                Save Customer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
