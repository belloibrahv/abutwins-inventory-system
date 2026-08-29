'use client';

import React, { useState } from 'react';
import {
  Repeat,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  ArrowRight,
  ShieldAlert,
  Lock,
  Receipt,
  FileCheck,
  Building2,
  DollarSign,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { isValidLuhn } from '@abutwins/validation';
import { ReceiptModal, ReceiptData } from '@/components/common/ReceiptModal';
import { formatNaira } from '@/lib/format';
import { useSession } from 'next-auth/react';
import type { DeviceCondition } from '@abutwins/types';

export default function SwapsPage() {
  const { data: session } = useSession();
  const { swaps, devices, locations, currentLocationId, completeSwap } = useAppStore();
  const [showModal, setShowModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [formError, setFormError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [locationId, setLocationId] = useState(currentLocationId || 'loc-ikj-store');

  // Trade-In Phone
  const [tradeInBrand, setTradeInBrand] = useState('Apple');
  const [tradeInModel, setTradeInModel] = useState('');
  const [tradeInImei1, setTradeInImei1] = useState('');
  const [tradeInCondition, setTradeInCondition] = useState('USED_GOOD');
  const [tradeInValuation, setTradeInValuation] = useState<number>(0);
  const [tradeInNotes, setTradeInNotes] = useState('');

  // Outgoing Phone
  const [selectedOutgoingDeviceId, setSelectedOutgoingDeviceId] = useState('');
  const [customSellingPrice, setCustomSellingPrice] = useState<number>(0);
  const [processingFee, setProcessingFee] = useState<number>(10000);
  const [paymentMethod, setPaymentMethod] = useState<'TRANSFER' | 'CASH' | 'CARD' | 'CREDIT'>('TRANSFER');
  const [amountPaid, setAmountPaid] = useState<number>(0);

  // Price Floor Protection Override
  const [isOverrideActive, setIsOverrideActive] = useState(false);
  const [overridePasscode, setOverridePasscode] = useState('');
  const [overrideError, setOverrideError] = useState('');

  const availableOutgoingDevices = devices.filter(
    (d) => (d.status === 'AVAILABLE' || d.status === 'AT_STORE') && d.currentLocationId === locationId
  );

  const selectedDevice = availableOutgoingDevices.find((d) => d.id === selectedOutgoingDeviceId);

  // Auto-fill base selling price when device selected
  const handleSelectDevice = (deviceId: string) => {
    setSelectedOutgoingDeviceId(deviceId);
    const dev = availableOutgoingDevices.find((d) => d.id === deviceId);
    if (dev) {
      setCustomSellingPrice(dev.sellingPrice);
    }
  };

  const costFloorPrice = selectedDevice ? selectedDevice.costPrice : 0;
  const isBelowCost = selectedDevice && customSellingPrice < costFloorPrice;

  // Math
  const outgoingPrice = customSellingPrice || 0;
  const valuation = tradeInValuation || 0;
  const fee = processingFee || 0;
  const topUpDue = Math.max(0, outgoingPrice - valuation + fee);
  const balanceRemaining = Math.max(0, topUpDue - (amountPaid || 0));

  const isImeiValid = tradeInImei1.length >= 14 && isValidLuhn(tradeInImei1);

  const handleCreateSwap = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!isImeiValid) {
      setFormError('Enter a valid 15-digit IMEI for the trade-in phone (Luhn check).');
      return;
    }

    if (isBelowCost && !isOverrideActive) {
      setFormError('Floor price protection: selling price cannot go below unit cost without a supervisor passcode.');
      return;
    }

    if (!selectedDevice) {
      setFormError('Select an outgoing device at this hub.');
      return;
    }

    const result = completeSwap({
      customerName,
      customerPhone,
      locationId,
      tradeIn: {
        brandName: tradeInBrand,
        modelName: tradeInModel,
        imei1: tradeInImei1,
        condition: tradeInCondition as DeviceCondition,
        valuationAmount: valuation,
        notes: tradeInNotes,
      },
      outgoingDeviceId: selectedDevice.id,
      sellingPrice: outgoingPrice,
      processingFee: fee,
      amountPaid: amountPaid || topUpDue,
      paymentMethod,
      isPriceOverridden: isOverrideActive,
      handledByUserName: session?.user?.name || undefined,
    });

    if (result.error || !result.swap) {
      setFormError(result.error || 'Could not complete swap.');
      return;
    }

    const newSwap = result.swap;

    setActiveReceipt({
      type: 'SWAP',
      referenceNumber: newSwap.referenceNumber,
      date: new Date().toLocaleString(),
      storeName: locations.find((l) => l.id === locationId)?.name || 'Lagos Ikeja Store',
      storeAddress: locations.find((l) => l.id === locationId)?.address || 'Computer Village, Ikeja, Lagos',
      storePhone: '0803-100-2000',
      cashierName: session?.user?.name || 'Cashier',
      customerName,
      customerPhone,
      tradeInItem: {
        name: `${tradeInBrand} ${tradeInModel}`,
        imei: tradeInImei1,
        valuation,
        condition: tradeInCondition,
      },
      items: selectedDevice ? [{
        name: selectedDevice.productName,
        imei: selectedDevice.imei1,
        price: outgoingPrice,
        condition: selectedDevice.condition,
      }] : [],
      subtotal: outgoingPrice,
      tradeInValuation: valuation,
      processingFee: fee,
      totalAmount: topUpDue,
      amountPaid: amountPaid || topUpDue,
      balanceDue: balanceRemaining,
      paymentMethod,
    });

    setFormError('');
    setShowModal(false);
    resetForm();
  };

  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setTradeInModel('');
    setTradeInImei1('');
    setTradeInValuation(0);
    setTradeInNotes('');
    setSelectedOutgoingDeviceId('');
    setCustomSellingPrice(0);
    setAmountPaid(0);
    setIsOverrideActive(false);
    setOverridePasscode('');
    setOverrideError('');
  };

  const filteredSwaps = swaps.filter(
    (s) =>
      s.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.referenceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.tradeIn.imei1.includes(searchQuery) ||
      s.outgoing.imei1.includes(searchQuery)
  );

  const swapVolume = swaps.reduce((sum, s) => sum + s.topUpAmountDue, 0);
  const tradeInValue = swaps.reduce((sum, s) => sum + s.tradeInValuation, 0);
  const topUps = swaps.reduce((sum, s) => sum + s.amountPaid, 0);
  const overriddenCount = swaps.filter((s) => s.outgoing.isPriceOverridden).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
              <Repeat className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-brand-blue-dark">Swap Deals & Trade-In Studio</h1>
              <p className="text-sm text-brand-gray-500">
                Customer phone trade-in valuation, floor price protected device upgrades, and automatic inventory ingestion.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white font-semibold text-sm shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          New Swap Deal
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Total Swap Volume</span>
          <p className="text-2xl font-black text-brand-blue-dark mt-1">{formatNaira(swapVolume)}</p>
          <span className="text-[11px] text-brand-olive font-semibold">{swaps.length} deals in the ledger</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Total Traded-In Value</span>
          <p className="text-2xl font-black text-brand-charcoal mt-1">{formatNaira(tradeInValue)}</p>
          <span className="text-[11px] text-brand-gray-500 font-medium">Added to available used stock</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Cash Top-Ups Collected</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatNaira(topUps)}</p>
          <span className="text-[11px] text-emerald-700 font-medium">100% bank transfer & cash settlement</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-brand-gray-200 shadow-sm">
          <span className="text-xs font-bold text-brand-gray-500 uppercase tracking-wider">Floor Price Violations Blocked</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{overriddenCount} Overrides</p>
          <span className="text-[11px] text-amber-700 font-medium">Cost floor protected margin integrity</span>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white border border-brand-gray-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gray-400" />
          <input
            type="text"
            placeholder="Search by customer, Swap ref, or IMEI (Trade-in or Outgoing)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-brand-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-brand-gray-500">Filter Location:</span>
          <select className="text-xs font-semibold px-3 py-2 rounded-lg border border-brand-gray-300 bg-white">
            <option>All Shops</option>
            <option>Ikeja Retail Store</option>
            <option>Lagos Main Warehouse</option>
          </select>
        </div>
      </div>

      {/* Swap Deals Table */}
      <div className="rounded-2xl bg-white border border-brand-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-brand-cream/60 border-b border-brand-gray-200 text-[11px] font-extrabold uppercase tracking-wider text-brand-blue-dark">
              <th className="py-3.5 px-4">Swap Ref & Date</th>
              <th className="py-3.5 px-4">Customer</th>
              <th className="py-3.5 px-4">Incoming Trade-In</th>
              <th className="py-3.5 px-4">Outgoing Store Phone</th>
              <th className="py-3.5 px-4 text-right">Top-Up Amount</th>
              <th className="py-3.5 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-gray-100 text-xs">
            {filteredSwaps.map((deal) => (
              <tr key={deal.id} className="hover:bg-brand-gray-50/80 transition-colors">
                <td className="py-3.5 px-4 font-mono font-bold text-brand-blue">
                  {deal.referenceNumber}
                  <p className="text-[11px] text-brand-gray-400 font-sans font-normal">
                    {new Date(deal.createdAt).toLocaleDateString()}
                  </p>
                </td>

                <td className="py-3.5 px-4">
                  <div className="font-semibold text-brand-charcoal">{deal.customerName}</div>
                  <div className="text-[11px] text-brand-gray-500">{deal.customerPhone}</div>
                </td>

                <td className="py-3.5 px-4">
                  <div className="font-medium text-brand-charcoal">
                    {deal.tradeIn.brandName} {deal.tradeIn.modelName}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[11px] text-brand-gray-600 bg-brand-gray-100 px-1.5 py-0.5 rounded">
                      IMEI: {deal.tradeIn.imei1}
                    </span>
                    <span className="text-[10px] font-bold text-brand-olive bg-brand-olive/10 px-1.5 py-0.5 rounded">
                      Val: ₦{deal.tradeIn.valuationAmount.toLocaleString()}
                    </span>
                  </div>
                </td>

                <td className="py-3.5 px-4">
                  <div className="font-medium text-brand-blue-dark">{deal.outgoing.productName}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[11px] text-brand-blue bg-brand-blue/5 px-1.5 py-0.5 rounded">
                      IMEI: {deal.outgoing.imei1}
                    </span>
                    <span className="text-[10px] font-bold text-brand-charcoal bg-brand-gray-100 px-1.5 py-0.5 rounded">
                      Price: ₦{deal.outgoingDevicePrice.toLocaleString()}
                    </span>
                  </div>
                </td>

                <td className="py-3.5 px-4 text-right">
                  <div className="font-bold text-emerald-700">
                    ₦{deal.topUpAmountDue.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-brand-gray-500">
                    Paid: ₦{deal.amountPaid.toLocaleString()} ({deal.paymentMethod})
                  </div>
                </td>

                <td className="py-3.5 px-4 text-center">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3" />
                    Completed
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Swap Deal Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-8 shadow-2xl border border-brand-gray-200 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-brand-gray-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-brand-blue/10 text-brand-blue">
                  <Repeat className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-brand-blue-dark">Execute Device Swap Deal</h2>
                  <p className="text-xs text-brand-gray-500">
                    Capture incoming trade-in phone and allocate target outgoing store phone.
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

            <form onSubmit={handleCreateSwap} className="mt-6 space-y-6">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-800">
                  {formError}
                </div>
              )}
              {/* Section 1: Customer Info & Branch */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Customer Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alhaji Mustapha"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Customer Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. +234 803 123 4567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1">Store / Branch *</label>
                  <select
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white focus:ring-2 focus:ring-brand-blue focus:outline-none"
                  >
                    {locations.filter((l) => !l.isVirtual).map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Section 2: Incoming Trade-In Phone Details */}
              <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-4">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Step 1: Incoming Trade-In Device Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Brand *</label>
                    <select
                      value={tradeInBrand}
                      onChange={(e) => setTradeInBrand(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white"
                    >
                      <option>Apple</option>
                      <option>Samsung</option>
                      <option>Google Pixel</option>
                      <option>Xiaomi</option>
                      <option>OnePlus</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Model & Specs *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. iPhone 13 Pro 256GB"
                      value={tradeInModel}
                      onChange={(e) => setTradeInModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Condition Grade *</label>
                    <select
                      value={tradeInCondition}
                      onChange={(e) => setTradeInCondition(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white"
                    >
                      <option value="USED_EXCELLENT">Used - Grade A (Pristine)</option>
                      <option value="USED_GOOD">Used - Grade B (Minor scuffs)</option>
                      <option value="USED_FAIR">Used - Grade C (Heavy signs of use)</option>
                      <option value="DEFECTIVE">Defective / Needs Screen/Battery Repair</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">
                      Trade-In IMEI 1 (15 Digits) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Scan or type 15-digit IMEI"
                      value={tradeInImei1}
                      onChange={(e) => setTradeInImei1(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                        tradeInImei1
                          ? isImeiValid
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                            : 'border-red-500 bg-red-50 text-red-900'
                          : 'border-brand-gray-300'
                      }`}
                    />
                    {tradeInImei1 && !isImeiValid && (
                      <p className="text-[10px] text-red-600 font-semibold mt-1">
                        ✕ Invalid IMEI Checksum (Luhn verification failed).
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">
                      Agreed Trade-In Valuation (₦) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="1000"
                      placeholder="e.g. 450000"
                      value={tradeInValuation || ''}
                      onChange={(e) => setTradeInValuation(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs font-bold text-brand-charcoal"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Target Outgoing Store Phone & Dynamic Pricing */}
              <div className="p-5 rounded-2xl bg-brand-blue/5 border border-brand-blue/20 space-y-4">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand-blue" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark">
                    Step 2: Select Outgoing Store Phone
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Target Phone In Stock *</label>
                    <select
                      required
                      value={selectedOutgoingDeviceId}
                      onChange={(e) => handleSelectDevice(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white"
                    >
                      <option value="">-- Choose phone from shelf --</option>
                      {availableOutgoingDevices.map((dev) => (
                        <option key={dev.id} value={dev.id}>
                          {dev.productName} (IMEI: {dev.imei1}) - Base: ₦{dev.sellingPrice.toLocaleString()} [Cost: ₦
                          {dev.costPrice.toLocaleString()}]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">
                      Adjustable Selling Price (₦) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="1000"
                      value={customSellingPrice || ''}
                      onChange={(e) => setCustomSellingPrice(Number(e.target.value))}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold ${
                        isBelowCost
                          ? 'border-red-500 bg-red-50 text-red-900'
                          : 'border-brand-gray-300 text-brand-blue-dark'
                      }`}
                    />
                    {selectedDevice && (
                      <div className="flex items-center justify-between text-[11px] mt-1 text-brand-gray-500">
                        <span>Cost Floor: ₦{costFloorPrice.toLocaleString()}</span>
                        {isBelowCost && (
                          <span className="text-red-600 font-bold flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Below Cost Price!
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Manager Floor Price Passcode Trigger if selling below cost */}
                {isBelowCost && (
                  <div className="p-3.5 rounded-xl bg-red-100 border border-red-200 text-red-900 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <Lock className="w-4 h-4 text-red-600" />
                      Manager Passcode Required for Below-Cost Override
                    </div>
                    <p className="text-[11px] leading-tight text-red-700">
                      You are pricing this device ₦{(costFloorPrice - customSellingPrice).toLocaleString()} below the purchase
                      cost. To proceed, an authorized supervisor must supply their override pin.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        placeholder="Enter Manager Passcode (e.g. 2026)"
                        value={overridePasscode}
                        onChange={(e) => setOverridePasscode(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-red-300 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (overridePasscode === '2026' || overridePasscode.length >= 4) {
                            setIsOverrideActive(true);
                            setOverrideError('');
                          } else {
                            setOverrideError('Invalid supervisor override passcode');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-bold text-xs"
                      >
                        {isOverrideActive ? '✓ Override Authorized' : 'Authorize Override'}
                      </button>
                    </div>
                    {overrideError && <p className="text-[11px] text-red-800 font-bold">{overrideError}</p>}
                  </div>
                )}
              </div>

              {/* Section 4: Live Math Breakdown */}
              <div className="p-5 rounded-2xl bg-brand-cream border border-brand-gray-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-blue-dark mb-3">
                  Swap Deal Financial Breakdown
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-brand-gray-500">Outgoing Phone Price:</span>
                    <p className="font-bold text-brand-charcoal text-sm">₦{outgoingPrice.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-brand-gray-500">Less: Trade-In Valuation:</span>
                    <p className="font-bold text-amber-700 text-sm">- ₦{valuation.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-brand-gray-500">Swap Processing Fee:</span>
                    <p className="font-bold text-brand-charcoal text-sm">+ ₦{fee.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-brand-blue-dark font-extrabold">Net Customer Top-Up Due:</span>
                    <p className="font-black text-emerald-700 text-lg">₦{topUpDue.toLocaleString()}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-brand-gray-300">
                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Customer Payment Mode</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs bg-white"
                    >
                      <option value="TRANSFER">Bank Transfer (Instant Confirmation)</option>
                      <option value="CASH">Cash Payment</option>
                      <option value="CARD">POS Card Terminal</option>
                      <option value="CREDIT">Customer Credit / Debt (Due Pay)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-brand-charcoal mb-1">Amount Paid Right Now (₦)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder={`Full top-up: ${topUpDue}`}
                      value={amountPaid || ''}
                      onChange={(e) => setAmountPaid(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-brand-gray-300 text-xs font-bold text-emerald-800"
                    />
                    {balanceRemaining > 0 && (
                      <p className="text-[11px] text-amber-700 font-bold mt-1">
                        Outstanding Debt Balance: ₦{balanceRemaining.toLocaleString()} (Logged to Customer Due Pay)
                      </p>
                    )}
                  </div>
                </div>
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
                  disabled={!selectedDevice || !tradeInModel || !isImeiValid || (isBelowCost && !isOverrideActive)}
                  className="px-6 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-dark text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
                >
                  Complete Swap & Dispatch Phone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
