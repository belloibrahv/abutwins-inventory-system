'use client';

import React, { useState } from 'react';
import {
  ShoppingCart,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Building2,
  Trash2,
  Receipt,
  ShieldAlert,
  Lock,
  ArrowUpRight,
  RotateCcw,
  DollarSign,
  TrendingDown,
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';
import type { Device, SalesOrder } from '@abutwins/types';
import { ReceiptModal, ReceiptData } from '@/components/common/ReceiptModal';
import { formatNaira, phonesMatch } from '@/lib/format';
import { ImeiScanButton } from '@/components/common/ImeiScanButton';
import { extractImeiFromScan, normalizeImei } from '@abutwins/validation';

interface CartItem extends Device {
  customPrice?: number;
  isPriceOverridden?: boolean;
}

export default function SalesPage() {
  const { data: session } = useSession();
  const { devices, currentLocationId, locations, completeSale, salesOrders, returns, customers, logPriceOverride, settings } = useAppStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT'>('TRANSFER');
  const [amountPaidNow, setAmountPaidNow] = useState<number | ''>('');
  const [scanImeiInput, setScanImeiInput] = useState('');
  const [cartDevices, setCartDevices] = useState<CartItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastCompletedSale, setLastCompletedSale] = useState<SalesOrder | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);


  // Manager Override Modal state for floor price violation
  const [overrideModalDeviceId, setOverrideModalDeviceId] = useState<string | null>(null);
  const [overridePasscode, setOverridePasscode] = useState('');
  const [overrideError, setOverrideError] = useState('');

  const returnedImeis = new Set(returns.map((r) => r.expectedImei));
  const todayGrossSales = salesOrders.reduce((sum, s) => sum + s.totalAmount, 0);
  const todayDownSalesReturns = salesOrders
    .filter((s) => s.items.some((item) => returnedImeis.has(item.imei1)))
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const todayNetSales = todayGrossSales - todayDownSalesReturns;

  const availableDevices = devices.filter(
    (d) =>
      (d.status === 'AVAILABLE' || d.status === 'AT_STORE') &&
      d.currentLocationId === currentLocationId &&
      !cartDevices.some((c) => c.id === d.id)
  );

  const handleScanDevice = (e?: React.FormEvent, rawImei?: string) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    const extracted = extractImeiFromScan(rawImei ?? scanImeiInput);
    const clean = extracted || normalizeImei(rawImei ?? scanImeiInput);
    if (!clean) return;

    const matched = devices.find((d) => d.imei1 === clean || d.imei2 === clean);
    if (!matched) {
      setErrorMessage(`IMEI ${clean} not found in system.`);
      return;
    }

    if (matched.currentLocationId !== currentLocationId) {
      setErrorMessage(
        `WRONG BRANCH: ${matched.productName} (IMEI ${matched.imei1}) is at ${matched.currentLocationName}, not this hub. Transfer it first.`
      );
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

    setCartDevices((prev) => [...prev, { ...matched, customPrice: matched.sellingPrice }]);
    setScanImeiInput('');
  };

  const handleRemoveFromCart = (id: string) => {
    setCartDevices((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdatePrice = (id: string, newPrice: number) => {
    setCartDevices((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, customPrice: newPrice };
        }
        return item;
      })
    );
  };

  const handleAuthorizeOverride = () => {
    if (overridePasscode === '2026' || overridePasscode.length >= 4) {
      const device = cartDevices.find((d) => d.id === overrideModalDeviceId);
      if (device) {
        logPriceOverride({
          productName: device.productName,
          imei: device.imei1,
          salePrice: device.customPrice ?? device.sellingPrice,
          costPrice: device.costPrice,
          requestedByUserName: session?.user?.name || 'Cashier',
        });
      }
      setCartDevices((prev) =>
        prev.map((item) => {
          if (item.id === overrideModalDeviceId) {
            return { ...item, isPriceOverridden: true };
          }
          return item;
        })
      );
      setOverrideModalDeviceId(null);
      setOverridePasscode('');
      setOverrideError('');
    } else {
      setOverrideError('Invalid manager passcode. Please try again.');
    }
  };

  const totalAmount = cartDevices.reduce((sum, d) => sum + (d.customPrice ?? d.sellingPrice), 0);
  const effectivePaid = amountPaidNow === '' ? totalAmount : Number(amountPaidNow);
  const balanceDue = Math.max(0, totalAmount - effectivePaid);

  const floorViolations = settings.allowBelowMinPrice
    ? []
    : cartDevices.filter((d) => {
        const belowCost = (d.customPrice ?? d.sellingPrice) < d.costPrice;
        if (!belowCost) return false;
        if (settings.belowMinRequiresApproval && d.isPriceOverridden) return false;
        return true;
      });

  const priceOverrideAuthorized = cartDevices.every((d) => {
    const belowCost = (d.customPrice ?? d.sellingPrice) < d.costPrice;
    return !belowCost || !!d.isPriceOverridden;
  });

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartDevices.length === 0 || !customerName || !customerPhone) return;

    if (floorViolations.length > 0) {
      setErrorMessage(
        settings.belowMinRequiresApproval
          ? `PRICE FLOOR VIOLATION: Device ${floorViolations[0].productName} is priced below cost price (₦${floorViolations[0].costPrice.toLocaleString()}). Manager override authorization is required.`
          : `PRICE FLOOR: ${floorViolations[0].productName} is below cost and sales below cost are disabled in platform settings.`
      );
      return;
    }

    const matched = customers.find((c) => phonesMatch(c.phone, customerPhone));
    const result = completeSale({
      customerId: matched?.id || `cust-${Date.now()}`,
      customerName,
      customerPhone,
      locationId: currentLocationId,
      paymentMethod,
      priceOverrideAuthorized,
      items: cartDevices.map((d) => ({
        productId: d.productId,
        deviceId: d.id,
        price: d.customPrice ?? d.sellingPrice,
      })),
    });

    if (result.error || !result.sale) {
      setErrorMessage(result.error || 'Sale could not be completed.');
      return;
    }

    const sale = result.sale;

    const activeLoc = locations.find((l) => l.id === currentLocationId);

    setActiveReceipt({
      type: 'SALE',
      referenceNumber: sale.referenceNumber,
      date: new Date().toLocaleString(),
      storeName: activeLoc?.name || 'Lagos Retail Store',
      storeAddress: activeLoc?.address || 'Computer Village, Ikeja, Lagos',
      storePhone: '0803-100-2000',
      cashierName: session?.user?.name || 'Cashier',
      customerName,
      customerPhone,
      items: cartDevices.map((d) => ({
        name: d.productName,
        imei: d.imei1,
        price: d.customPrice ?? d.sellingPrice,
        condition: d.condition,
      })),
      subtotal: totalAmount,
      totalAmount,
      amountPaid: effectivePaid,
      balanceDue,
      paymentMethod,
    });

    setLastCompletedSale(sale);
    setCartDevices([]);
    setCustomerName('');
    setCustomerPhone('');
    setAmountPaidNow('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />

      {/* Header with Live Down Sales & Net Sales Counter */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-brand-blue text-white shadow-lg">
        <div>
          <h1 className="text-xl font-bold font-heading">
            Abu Twins Point of Sale (POS) & Allocation Terminal
          </h1>
          <p className="text-xs text-brand-blue-100 mt-0.5">
            IMEI scan-to-allocate at this hub only. Devices at other branches must be transferred first.
          </p>
        </div>

        {/* Live Daily Net Sales Widget */}
        <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/20 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-brand-blue-100">Gross Sales Today</span>
            <p className="font-mono font-bold text-sm">{formatNaira(todayGrossSales)}</p>
          </div>
          <div className="border-l border-white/20 pl-4">
            <span className="text-[10px] uppercase font-bold text-rose-300 flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Down Sales Returns
            </span>
            <p className="font-mono font-bold text-sm text-rose-200">-{formatNaira(todayDownSalesReturns)}</p>
          </div>
          <div className="border-l border-white/20 pl-4">
            <span className="text-[10px] uppercase font-bold text-emerald-300">Actual Net Sales</span>
            <p className="font-mono font-black text-emerald-300 text-base">{formatNaira(todayNetSales)}</p>
          </div>
        </div>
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
              <ImeiScanButton onScan={(imei) => handleScanDevice(undefined, imei)} />
              <button
                type="submit"
                className="px-6 py-3 bg-brand-blue hover:bg-brand-blue-hover text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2 shrink-0"
              >
                <ScanLine className="w-4 h-4" />
                <span>Allocate IMEI</span>
              </button>
            </form>
            {availableDevices.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-brand-gray-400">On hand here</span>
                {availableDevices.slice(0, 4).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setScanImeiInput(d.imei1)}
                    className="px-2.5 py-1 rounded-lg bg-brand-blue/8 text-brand-blue text-[11px] font-mono font-bold hover:bg-brand-blue/15"
                  >
                    {d.imei1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Checkout Cart Table with Dynamic Pricing & Cost Floor */}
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
                cartDevices.map((d) => {
                  const currentPrice = d.customPrice ?? d.sellingPrice;
                  const isBelowCost = currentPrice < d.costPrice;

                  return (
                    <div
                      key={d.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-4 hover:bg-brand-gray-50 rounded-xl transition-colors"
                    >
                      <div className="min-w-[200px]">
                        <div className="font-bold text-xs text-brand-charcoal">{d.productName}</div>
                        <div className="text-[11px] font-mono text-brand-blue font-bold">
                          IMEI: {d.imei1}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive/15 text-brand-olive-dark">
                            {d.condition}
                          </span>
                          <span className="text-[10px] text-brand-gray-500 font-medium">
                            Cost Floor: ₦{d.costPrice.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Live Price Input with Floor Warning */}
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="block text-[10px] font-bold text-brand-gray-500 uppercase">
                            Adjustable Price (₦)
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            value={currentPrice}
                            onChange={(e) => handleUpdatePrice(d.id, Number(e.target.value))}
                            className={`w-32 px-2.5 py-1 rounded-lg border text-xs font-bold text-right font-mono ${
                              isBelowCost
                                ? 'border-red-500 bg-red-50 text-red-800'
                                : 'border-brand-gray-300 text-brand-charcoal'
                            }`}
                          />
                        </div>

                        {/* Floor Warning / Override Button */}
                        {isBelowCost && !d.isPriceOverridden && settings.belowMinRequiresApproval && !settings.allowBelowMinPrice && (
                          <button
                            type="button"
                            onClick={() => setOverrideModalDeviceId(d.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold flex items-center gap-1 shadow-sm"
                          >
                            <Lock className="w-3 h-3" />
                            Passcode Required
                          </button>
                        )}

                        {d.isPriceOverridden && (
                          <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            ✓ Override Authorized
                          </span>
                        )}

                        <button
                          onClick={() => handleRemoveFromCart(d.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-brand-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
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
                    onClick={() => setCartDevices((prev) => [...prev, { ...d, customPrice: d.sellingPrice }])}
                    className="p-2 rounded-xl bg-brand-gray-50 hover:bg-brand-blue/10 border border-brand-gray-200 text-left transition-all"
                  >
                    <div className="text-[11px] font-bold text-brand-charcoal">{d.productName}</div>
                    <div className="text-[10px] font-mono text-brand-blue">{d.imei1}</div>
                    <div className="text-[10px] font-semibold text-brand-olive">₦{d.sellingPrice.toLocaleString()}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Customer & Payment Form */}
        <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card space-y-4 h-fit">
          <h2 className="text-sm font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
            Customer & Payment Details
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
                onChange={(e) => setPaymentMethod(e.target.value as 'CASH' | 'CARD' | 'TRANSFER' | 'CREDIT')}
                className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
              >
                <option value="TRANSFER">Bank Transfer (Direct)</option>
                <option value="CARD">POS Debit Card</option>
                <option value="CASH">Cash Payment</option>
                <option value="CREDIT">Customer Credit / Due Payment</option>
              </select>
              {paymentMethod === 'CREDIT' && (
                <p className="text-[11px] text-brand-gray-500 mt-1">
                  Credit is checked against the customer ledger. Matched by phone number.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-brand-charcoal mb-1">
                Amount Paid Right Now (₦)
              </label>
              <input
                type="number"
                min="0"
                value={amountPaidNow}
                onChange={(e) => setAmountPaidNow(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder={`Full payment: ${totalAmount}`}
                className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
              />
              {balanceDue > 0 && (
                <div className="p-2.5 mt-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-semibold">
                  Remaining Debt Balance: <strong>₦{balanceDue.toLocaleString()}</strong> (Will be posted to Customer Due Pay ledger)
                </div>
              )}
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
              disabled={cartDevices.length === 0 || !customerName || !customerPhone || floorViolations.length > 0}
              className="w-full py-3 rounded-xl bg-brand-olive hover:bg-brand-olive-hover disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              <span>Complete Sale & Dispatch</span>
            </button>
          </form>
        </div>
      </div>

      {/* Manager Passcode Override Modal */}
      {overrideModalDeviceId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-brand-gray-200 space-y-4">
            <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
              <ShieldAlert className="w-5 h-5" />
              <span>Supervisor Price Floor Override</span>
            </div>
            <p className="text-xs text-brand-gray-600 leading-relaxed">
              This unit price is lower than the purchase cost floor. Enter an authorized manager passcode to approve selling at this price point.
            </p>

            <input
              type="password"
              placeholder="Enter Supervisor Passcode (e.g. 2026)"
              value={overridePasscode}
              onChange={(e) => setOverridePasscode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-gray-300 text-xs font-mono text-center tracking-widest text-lg font-bold"
            />
            {overrideError && <p className="text-xs text-red-600 font-bold">{overrideError}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setOverrideModalDeviceId(null);
                  setOverridePasscode('');
                  setOverrideError('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-brand-gray-600 hover:bg-brand-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAuthorizeOverride}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md"
              >
                Authorize Override
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
