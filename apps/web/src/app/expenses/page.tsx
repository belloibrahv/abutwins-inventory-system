'use client';

import React, { useState } from 'react';
import {
  Wallet,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Building2,
  Calendar,
  DollarSign,
  TrendingDown,
  ShieldCheck,
  FileText,
  Filter,
} from 'lucide-react';
import { mockExpenses, mockLocations } from '@/lib/mockData';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState(mockExpenses);
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('POWER_AND_FUEL');
  const [amount, setAmount] = useState<number>(0);
  const [locationId, setLocationId] = useState('loc-ikj-store');
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'CASH' | 'PETTY_CASH' | 'CARD'>('BANK_TRANSFER');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [description, setDescription] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0]);
  const [reasonForBackdating, setReasonForBackdating] = useState('');

  const isBackdated = effectiveDate !== new Date().toISOString().split('T')[0];

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();

    if (isBackdated && !reasonForBackdating) {
      alert('Anti-Backdating Audit Rule: Please state a clear reason for logging an expense for a prior date.');
      return;
    }

    const newExpense = {
      id: `exp-${Date.now()}`,
      voucherNumber: `EXP-2026-${Math.floor(100000 + Math.random() * 900000)}`,
      organizationId: 'org-abutwins-01',
      locationId,
      locationName: mockLocations.find((l) => l.id === locationId)?.name || 'Store',
      category,
      title,
      description,
      amount,
      currency: 'NGN',
      paymentMethod,
      beneficiaryName,
      receiptNumber,
      recordedByUserId: 'usr-admin-01',
      recordedByUserName: 'Alhaji Abubakar',
      status: 'APPROVED',
      createdAt: new Date().toISOString(),
      effectiveDate,
      reasonForBackdating: isBackdated ? reasonForBackdating : undefined,
    };

    setExpenses([newExpense, ...expenses]);
    setShowModal(false);
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setCategory('POWER_AND_FUEL');
    setAmount(0);
    setBeneficiaryName('');
    setReceiptNumber('');
    setDescription('');
    setEffectiveDate(new Date().toISOString().split('T')[0]);
    setReasonForBackdating('');
  };

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.beneficiaryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.voucherNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryFilter === 'ALL' || e.category === selectedCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-brand-blue-dark">Finance & Operational Expenses Ledger</h1>
              <p className="text-sm text-brand-gray-500">
                Immutable expense recording, branch running costs, and anti-backdating audit logs.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold text-sm shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          Record Expense Voucher
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Total Monthly Expenses</span>
          <p className="text-2xl font-black text-rose-600 mt-1">₦{totalExpenseAmount.toLocaleString()}</p>
          <span className="text-[11px] text-brand-gray-500 font-medium">Auto-deducted from operating margin</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Power & Generator Fuel</span>
          <p className="text-2xl font-black text-amber-600 mt-1">₦240,000</p>
          <span className="text-[11px] text-amber-700 font-medium">38.7% of total operational costs</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Workshop Tools & Parts</span>
          <p className="text-2xl font-black text-brand-blue mt-1">₦185,000</p>
          <span className="text-[11px] text-brand-blue-dark font-medium">29.8% technical repair supplies</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Anti-Backdating Integrity</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">100% Verified</p>
          <span className="text-[11px] text-emerald-700 font-medium">System immutable timestamp enforced</span>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white border border-brand-gray-200 shadow-sm">
        <div className="relative flex-1 min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gray-400" />
          <input
            type="text"
            placeholder="Search voucher #, title, or vendor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-brand-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-brand-gray-400" />
          <select
            value={selectedCategoryFilter}
            onChange={(e) => setSelectedCategoryFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-2 rounded-lg border border-brand-gray-300 bg-white"
          >
            <option value="ALL">All Categories</option>
            <option value="POWER_AND_FUEL">Power & Fuel</option>
            <option value="RENT">Rent & Facility</option>
            <option value="LOGISTICS_AND_SHIPPING">Logistics & Shipping</option>
            <option value="WORKSHOP_TOOLS_AND_PARTS">Workshop Tools & Parts</option>
            <option value="SALARIES_AND_ALLOWANCES">Salaries & Allowances</option>
          </select>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="rounded-2xl bg-white border border-brand-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-brand-cream/60 border-b border-brand-gray-200 text-[11px] font-extrabold uppercase tracking-wider text-brand-blue-dark">
              <th className="py-3.5 px-4">Voucher #</th>
              <th className="py-3.5 px-4">Expense Title & Vendor</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Branch</th>
              <th className="py-3.5 px-4">Effective Date vs Logged Date</th>
              <th className="py-3.5 px-4 text-right">Amount</th>
              <th className="py-3.5 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-gray-100 text-xs">
            {filteredExpenses.map((exp) => (
              <tr key={exp.id} className="hover:bg-brand-gray-50/80 transition-colors">
                <td className="py-3.5 px-4 font-mono font-bold text-brand-blue">
                  {exp.voucherNumber}
                  {exp.receiptNumber && (
                    <p className="text-[10px] text-brand-gray-400 font-sans font-normal">
                      Rec: {exp.receiptNumber}
                    </p>
                  )}
                </td>

                <td className="py-3.5 px-4">
                  <div className="font-semibold text-brand-charcoal">{exp.title}</div>
                  <div className="text-[11px] text-brand-gray-500 font-medium">Paid to: {exp.beneficiaryName}</div>
                </td>

                <td className="py-3.5 px-4">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-brand-blue/5 text-brand-blue-dark">
                    {exp.category.replace(/_/g, ' ')}
                  </span>
                </td>

                <td className="py-3.5 px-4 text-brand-gray-600 font-medium">{exp.locationName}</td>

                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-1 font-semibold text-brand-charcoal">
                    <Calendar className="w-3.5 h-3.5 text-brand-gray-400" />
                    {exp.effectiveDate}
                  </div>
                  <div className="text-[10px] text-brand-gray-400">
                    Audit Logged: {new Date(exp.createdAt).toLocaleDateString()}
                  </div>
                </td>

                <td className="py-3.5 px-4 text-right">
                  <div className="font-bold text-rose-600 text-sm">
                    ₦{exp.amount.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-brand-gray-500">{exp.paymentMethod.replace(/_/g, ' ')}</div>
                </td>

                <td className="py-3.5 px-4 text-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3" />
                    Approved
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record Expense Voucher Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-brand-gray-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-brand-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-brand-blue-dark">Record Expense Voucher</h2>
                  <p className="text-xs text-brand-gray-500">
                    Immutable ledger voucher with strict server audit timestamping.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-brand-gray-400 hover:text-brand-charcoal font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Expense Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Generator Diesel (150 Litres)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Expense Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  >
                    <option value="POWER_AND_FUEL">Power & Generator Fuel</option>
                    <option value="RENT">Shop Rent & Facility Levies</option>
                    <option value="LOGISTICS_AND_SHIPPING">Logistics & Air Waybills</option>
                    <option value="WORKSHOP_TOOLS_AND_PARTS">Workshop Tools & Parts</option>
                    <option value="SALARIES_AND_ALLOWANCES">Staff Salaries & Allowances</option>
                    <option value="MARKETING_AND_ADS">Marketing & Promotions</option>
                    <option value="OFFICE_SUPPLIES">Office Supplies & Stationery</option>
                    <option value="MISCELLANEOUS">Miscellaneous</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Amount (₦) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="500"
                    placeholder="e.g. 150000"
                    value={amount || ''}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs font-bold text-rose-600 focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Beneficiary / Vendor *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TotalEnergies Ikeja"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Branch Location *</label>
                  <select
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  >
                    {mockLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white"
                  >
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="PETTY_CASH">Petty Cash</option>
                    <option value="CARD">Debit Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Receipt / Invoice Number</label>
                  <input
                    type="text"
                    placeholder="e.g. TOT-REC-8921"
                    value={receiptNumber}
                    onChange={(e) => setReceiptNumber(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs"
                  />
                </div>
              </div>

              {/* Anti-Backdating Section */}
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    Transaction Date & Anti-Backdating Audit Guard
                  </span>
                  <span className="text-[10px] font-mono text-brand-gray-500">
                    System Audit Time: {new Date().toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-brand-charcoal mb-1">
                      Business Occurrence Date
                    </label>
                    <input
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-brand-gray-300 text-xs bg-white font-mono"
                    />
                  </div>

                  {isBackdated && (
                    <div>
                      <label className="block text-[11px] font-semibold text-red-700 mb-1">
                        Mandatory Audit Reason for Back-Logging *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Late receipt submission by logistics vendor"
                        value={reasonForBackdating}
                        onChange={(e) => setReasonForBackdating(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">Description / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional details regarding this operational expenditure..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-brand-gray-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-brand-gray-300 font-semibold text-xs text-brand-gray-700 hover:bg-brand-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!title || !amount || (isBackdated && !reasonForBackdating)}
                  className="px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
                >
                  Confirm & Post to General Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
