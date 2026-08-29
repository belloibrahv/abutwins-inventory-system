'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Smartphone,
  Package,
  ShoppingCart,
  RotateCcw,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

export const GlobalSearchModal: React.FC = () => {
  const router = useRouter();
  const { isSearchOpen, setSearchOpen, devices, products, salesOrders, returns, customers, suppliers, purchaseOrders, swaps } = useAppStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      }
      if (e.key === 'Escape' && isSearchOpen) {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const cleanQuery = query.trim().toLowerCase();

  // Search matches
  const matchedDevices = cleanQuery
    ? devices.filter(
        (d) =>
          d.imei1.toLowerCase().includes(cleanQuery) ||
          d.imei2?.toLowerCase().includes(cleanQuery) ||
          d.serialNumber?.toLowerCase().includes(cleanQuery) ||
          d.productName.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedSales = cleanQuery
    ? salesOrders.filter(
        (s) =>
          s.referenceNumber.toLowerCase().includes(cleanQuery) ||
          s.customerName.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedProducts = cleanQuery
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(cleanQuery) ||
          p.sku.toLowerCase().includes(cleanQuery) ||
          p.barcode?.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedCustomers = cleanQuery
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(cleanQuery) ||
          c.phone.toLowerCase().includes(cleanQuery) ||
          c.email?.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedSuppliers = cleanQuery
    ? suppliers.filter(
        (s) =>
          s.name.toLowerCase().includes(cleanQuery) ||
          (s.phone || '').toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedPOs = cleanQuery
    ? purchaseOrders.filter(
        (p) =>
          p.referenceNumber.toLowerCase().includes(cleanQuery) ||
          p.supplierName.toLowerCase().includes(cleanQuery)
      )
    : [];

  const matchedSwaps = cleanQuery
    ? swaps.filter(
        (s) =>
          s.referenceNumber.toLowerCase().includes(cleanQuery) ||
          s.customerName.toLowerCase().includes(cleanQuery) ||
          s.tradeIn.imei1.includes(cleanQuery) ||
          s.outgoing.imei1.includes(cleanQuery)
      )
    : [];

  const matchedReturns = cleanQuery
    ? returns.filter(
        (r) =>
          r.referenceNumber.toLowerCase().includes(cleanQuery) ||
          r.expectedImei.includes(cleanQuery) ||
          r.scannedImei.includes(cleanQuery)
      )
    : [];

  const hasResults =
    matchedDevices.length +
      matchedSales.length +
      matchedReturns.length +
      matchedProducts.length +
      matchedCustomers.length +
      matchedSuppliers.length +
      matchedPOs.length +
      matchedSwaps.length >
    0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-brand-charcoal/60 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label="Global search">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Input Header */}
        <div className="p-4 border-b border-brand-gray-100 flex items-center gap-3 bg-brand-gray-50/70">
          <Search className="w-5 h-5 text-brand-blue shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exact IMEI, Serial, Product, Customer or Order..."
            className="w-full bg-transparent text-sm font-medium text-brand-charcoal placeholder-brand-gray-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setSearchOpen(false)}
            className="text-xs font-bold text-brand-gray-500 px-2 py-1 bg-white border border-brand-gray-200 rounded-md"
          >
            ESC
          </button>
        </div>

        {/* Results Body */}
        <div className="overflow-y-auto p-3 space-y-4 flex-1">
          {query === '' ? (
            <div className="text-center py-10 px-4">
              <div className="w-12 h-12 rounded-full bg-brand-blue/10 flex items-center justify-center mx-auto mb-3 text-brand-blue">
                <Smartphone className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-brand-charcoal">Quick Lookup Engine</p>
              <p className="text-xs text-brand-gray-500 max-w-sm mx-auto mt-1">
                Enter an IMEI to view device lifecycle, current location, condition, warranty, and sales history.
              </p>
            </div>
          ) : !hasResults ? (
            <div className="text-center py-10">
              <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-brand-charcoal">No exact matches found</p>
              <p className="text-xs text-brand-gray-400 mt-1">
                Verify the IMEI digits or check if device is pending sync.
              </p>
            </div>
          ) : (
            <>
              {/* Device Results */}
              {matchedDevices.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5 flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Devices ({matchedDevices.length})</span>
                  </div>
                  <div className="space-y-1">
                    {matchedDevices.map((device) => (
                      <div
                        key={device.id}
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(`/devices?imei=${device.imei1}`);
                        }}
                        className="p-2.5 rounded-xl hover:bg-brand-blue/5 border border-transparent hover:border-brand-blue/20 transition-all flex items-center justify-between cursor-pointer group"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-bold text-xs text-brand-charcoal">
                              {device.productName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-gray-100 text-brand-charcoal border border-brand-gray-200">
                              {device.status}
                            </span>
                          </div>
                          <p className="text-xs text-brand-gray-600 mt-0.5">
                            IMEI: <strong className="text-brand-blue font-mono">{device.imei1}</strong> | Loc: {device.currentLocationName}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-brand-gray-300 group-hover:text-brand-blue group-hover:translate-x-1 transition-all" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sales Orders */}
              {matchedSales.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-olive-dark px-2 mb-1.5 flex items-center gap-1.5">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Sales Orders ({matchedSales.length})</span>
                  </div>
                  <div className="space-y-1">
                    {matchedSales.map((sale) => (
                      <div
                        key={sale.id}
                        onClick={() => {
                          setSearchOpen(false);
                          router.push('/sales');
                        }}
                        className="p-2.5 rounded-xl hover:bg-brand-olive/5 border border-transparent hover:border-brand-olive/20 transition-all flex items-center justify-between cursor-pointer group"
                      >
                        <div>
                          <p className="font-heading font-bold text-xs text-brand-charcoal">
                            {sale.referenceNumber} — {sale.customerName}
                          </p>
                          <p className="text-xs text-brand-gray-500">
                            Total: ₦{sale.totalAmount.toLocaleString()} ({sale.paymentMethod})
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-brand-gray-300 group-hover:text-brand-olive group-hover:translate-x-1 transition-all" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {matchedCustomers.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5">
                    Customers ({matchedCustomers.length})
                  </div>
                  {matchedCustomers.slice(0, 5).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/customers');
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-brand-blue/5"
                    >
                      <p className="font-bold text-xs">{c.name}</p>
                      <p className="text-[11px] text-brand-gray-500">{c.phone}</p>
                    </button>
                  ))}
                </div>
              )}
              {matchedProducts.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5">
                    Products ({matchedProducts.length})
                  </div>
                  {matchedProducts.slice(0, 5).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/inventory');
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-brand-blue/5"
                    >
                      <p className="font-bold text-xs">{p.name}</p>
                      <p className="text-[11px] font-mono text-brand-gray-500">{p.sku}</p>
                    </button>
                  ))}
                </div>
              )}
              {matchedPOs.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5">
                    Purchase orders ({matchedPOs.length})
                  </div>
                  {matchedPOs.slice(0, 5).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/purchases');
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-brand-blue/5"
                    >
                      <p className="font-bold text-xs font-mono">{p.referenceNumber}</p>
                      <p className="text-[11px] text-brand-gray-500">{p.supplierName}</p>
                    </button>
                  ))}
                </div>
              )}
              {matchedSwaps.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5">
                    Swaps ({matchedSwaps.length})
                  </div>
                  {matchedSwaps.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/swaps');
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-brand-blue/5"
                    >
                      <p className="font-bold text-xs font-mono">{s.referenceNumber}</p>
                      <p className="text-[11px] text-brand-gray-500">{s.customerName}</p>
                    </button>
                  ))}
                </div>
              )}
              {matchedSuppliers.length > 0 && (
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-brand-blue px-2 mb-1.5">
                    Suppliers ({matchedSuppliers.length})
                  </div>
                  {matchedSuppliers.slice(0, 5).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push('/suppliers');
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-brand-blue/5"
                    >
                      <p className="font-bold text-xs">{s.name}</p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
