'use client';

import React, { useState } from 'react';
import {
  ShoppingCart,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  CreditCard,
  Building2,
  Trash2,
  Receipt,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Device, SalesOrder } from '@abutwins/types';

export default function SalesPage() {
  const { devices, currentLocationId, locations, completeSale, salesOrders } = useAppStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT'>('TRANSFER');
  const [scanImeiInput, setScanImeiInput] = useState('');
  const [cartDevices, setCartDevices] = useState<Device[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastCompletedSale, setLastCompletedSale] = useState<SalesOrder | null>(null);

  // Available devices in current store
  const availableDevices = devices.filter(
    (d) => (d.status === 'AVAILABLE' || d.status === 'AT_STORE') && !cartDevices.some((c) => c.id === d.id)
  );

  const handleScanDevice = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const clean = scanImeiInput.trim();
    if (!clean) return;

    const matched = devices.find((d) => d.imei1 === clean || d.imei2 === clean);
    if (!matched) {
      setErrorMessage(`IMEI ${clean} not found in system.`);
      return;
    }

    if (matched.status !== 'AVAILABLE' && matched.status !== 'AT_STORE') {
      setErrorMessage(
        `CANNOT ALLOCATE: Device ${matched.productName} (IMEI: ${matched.imei1}) is currently ${matched.status}. Only AVAILABLE devices can be sold.`
      );
      return;
    }

    if (cartDevices.some((c) => c.id === matched.id)) {
      setErrorMessage(`Device ${matched.imei1} is already in the checkout cart.`);
      return;
    }

    setCartDevices((prev) => [...prev, matched]);
    setScanImeiInput('');
  };

  const handleRemoveFromCart = (id: string) => {
    setCartDevices((prev) => prev.filter((d) => d.id !== id));
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartDevices.length === 0 || !customerName || !customerPhone) return;

    const sale = completeSale({
      customerId: `cust-${Date.now()}`,
      customerName,
      customerPhone,
      locationId: currentLocationId,
      paymentMethod,
      items: cartDevices.map((d) => ({
        productId: d.productId,
        deviceId: d.id,
        price: d.sellingPrice,
      })),
    });

    setLastCompletedSale(sale);
    setCartDevices([]);
    setCustomerName('');
    setCustomerPhone('');
  };

  const totalAmount = cartDevices.reduce((sum, d) => sum + d.sellingPrice, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
          Point of Sale (POS) & Allocation Terminal
        </h1>
        <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
          Scan IMEI to allocate physical device, link customer, and complete authoritative dispatch.
        </p>
      </div>

      {/* Error alert */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-xs font-bold animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Receipt Success Banner */}
      {lastCompletedSale && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span className="font-extrabold text-sm font-heading">
                Sale Confirmed — {lastCompletedSale.referenceNumber}
              </span>
            </div>
            <span className="font-extrabold text-sm text-emerald-700">
              ₦{lastCompletedSale.totalAmount.toLocaleString()} ({lastCompletedSale.paymentMethod})
            </span>
          </div>
          <p className="text-xs text-emerald-800">
            Customer: <strong>{lastCompletedSale.customerName}</strong> ({lastCompletedSale.customerPhone}). Device status updated to SOLD in audit ledger.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: IMEI Scanner & Cart */}
        <div className="lg:col-span-2 space-y-4">
          {/* Scan input */}
          <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card">
            <form onSubmit={handleScanDevice} className="flex gap-3">
              <input
                type="text"
                autoFocus
                value={scanImeiInput}
                onChange={(e) => setScanImeiInput(e.target.value)}
                placeholder="Scan IMEI to allocate device to sale..."
                className="flex-1 px-4 py-3 bg-brand-gray-50 rounded-xl border border-brand-gray-300 font-mono text-sm font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
              />
              <button
                type="submit"
                className="px-6 py-3 bg-brand-blue hover:bg-brand-blue-hover text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2 shrink-0"
              >
                <ScanLine className="w-4 h-4" />
                <span>Allocate IMEI</span>
              </button>
            </form>
          </div>

          {/* Checkout Cart Table */}
          <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
            <div className="p-4 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
              <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
                Allocated Devices ({cartDevices.length})
              </span>
              <span className="font-heading font-extrabold text-sm text-brand-blue">
                Subtotal: ₦{totalAmount.toLocaleString()}
              </span>
            </div>

            <div className="divide-y divide-brand-gray-100 p-2">
              {cartDevices.length === 0 ? (
                <div className="py-12 text-center text-xs text-brand-gray-400">
                  Cart is empty. Scan an IMEI above or pick from available devices below.
                </div>
              ) : (
                cartDevices.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 flex items-center justify-between hover:bg-brand-gray-50 rounded-xl transition-colors"
                  >
                    <div>
                      <div className="font-bold text-xs text-brand-charcoal">{d.productName}</div>
                      <div className="text-[11px] font-mono text-brand-blue font-bold">
                        IMEI: {d.imei1}
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive/15 text-brand-olive-dark">
                        {d.condition}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-heading font-bold text-xs text-brand-charcoal">
                        ₦{d.sellingPrice.toLocaleString()}
                      </span>
                      <button
                        onClick={() => handleRemoveFromCart(d.id)}
                        className="p-1 rounded-lg hover:bg-red-50 text-brand-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Select Available Devices */}
          {availableDevices.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-brand-gray-200 shadow-card">
              <h3 className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider mb-2">
                Quick Select Available Units ({availableDevices.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {availableDevices.slice(0, 6).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setCartDevices((prev) => [...prev, d])}
                    className="p-2 rounded-xl bg-brand-gray-50 hover:bg-brand-blue/10 border border-brand-gray-200 text-left transition-all"
                  >
                    <div className="text-[11px] font-bold text-brand-charcoal">{d.productName}</div>
                    <div className="text-[10px] font-mono text-brand-blue">{d.imei1}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Customer & Payment Form */}
        <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card space-y-4 h-fit">
          <h2 className="text-sm font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
            Customer & Payment
          </h2>

          <form onSubmit={handleCheckout} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brand-charcoal mb-1">
                Customer Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Chief Emeka Obi"
                className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-charcoal mb-1">
                Customer Phone Number *
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. +234 803 123 4567"
                className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-charcoal mb-1">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
              >
                <option value="TRANSFER">Bank Transfer (Direct)</option>
                <option value="CARD">POS Debit Card</option>
                <option value="CASH">Cash Payment</option>
                <option value="CREDIT">Store Credit / Consignment</option>
              </select>
            </div>

            {/* Total Summary */}
            <div className="p-4 rounded-xl bg-brand-cream/40 border border-brand-gray-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-brand-gray-500 font-medium">Items Count:</span>
                <span className="font-bold text-brand-charcoal">{cartDevices.length} Device(s)</span>
              </div>
              <div className="flex justify-between text-sm border-t border-brand-gray-200/80 pt-2">
                <span className="font-extrabold text-brand-charcoal">Total Due:</span>
                <span className="font-extrabold font-heading text-brand-blue text-base">
                  ₦{totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cartDevices.length === 0 || !customerName || !customerPhone}
              className="w-full py-3 rounded-xl bg-brand-olive hover:bg-brand-olive-hover disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              <span>Complete Sale & Dispatch</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
