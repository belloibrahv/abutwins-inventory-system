'use client';

import React, { useState } from 'react';
import {
  PackagePlus,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Building2,
  Smartphone,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { isValidLuhn, normalizeImei, extractImeiFromScan } from '@abutwins/validation';
import type { DeviceCondition } from '@abutwins/types';
import { ImeiScanButton } from '@/components/common/ImeiScanButton';

export default function ReceivingPage() {
  const { products, locations, currentLocationId, receiveDevices, devices } = useAppStore();

  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [selectedLocationId, setSelectedLocationId] = useState<string>(currentLocationId);
  const [selectedCondition, setSelectedCondition] = useState<DeviceCondition>('NEW');
  const [currentInputImei, setCurrentInputImei] = useState<string>('');
  const [scannedImeis, setScannedImeis] = useState<string[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // Handle adding IMEI to batch list
  const handleAddImei = (e?: React.FormEvent, rawImei?: string) => {
    if (e) e.preventDefault();
    setScanError(null);
    setSuccessMessage(null);

    const extracted = extractImeiFromScan(rawImei ?? currentInputImei);
    const clean = extracted || normalizeImei(rawImei ?? currentInputImei);

    if (!clean) return;

    // Check format / Luhn algorithm
    if (!isValidLuhn(clean)) {
      setScanError(`IMEI ${clean} failed Luhn checksum validation or has invalid length.`);
      return;
    }

    // Check duplicate in current scanned list
    if (scannedImeis.includes(clean)) {
      setScanError(`IMEI ${clean} is already scanned in this intake batch.`);
      return;
    }

    // Check duplicate in existing database
    const existing = devices.find((d) => d.imei1 === clean || d.imei2 === clean);
    if (existing) {
      setScanError(
        `DUPLICATE DETECTED: IMEI ${clean} is already registered as "${existing.productName}" in ${existing.currentLocationName} (Status: ${existing.status}).`
      );
      return;
    }

    // Add to list and clear input for fast rapid scanning
    setScannedImeis((prev) => [clean, ...prev]);
    setCurrentInputImei('');
  };

  const handleRemoveImei = (imei: string) => {
    setScannedImeis((prev) => prev.filter((i) => i !== imei));
  };

  const handleConfirmIntake = () => {
    if (scannedImeis.length === 0) return;

    const res = receiveDevices({
      productId: selectedProductId,
      imeis: scannedImeis,
      condition: selectedCondition,
      costPrice: selectedProduct?.defaultCostPrice || 0,
      sellingPrice: selectedProduct?.defaultSellingPrice || 0,
      locationId: selectedLocationId,
    });

    if (res.success) {
      setSuccessMessage(
        `Successfully registered and intake-confirmed ${res.addedCount} device(s) to inventory.`
      );
      setScannedImeis([]);
      setCurrentInputImei('');
      setScanError(null);
    } else {
      setScanError(`Failed to intake: duplicate IMEIs detected (${res.duplicates.join(', ')}).`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
          Rapid Stock Intake & IMEI Scanner
        </h1>
        <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
          Scan multiple devices into inventory with instant Luhn checksum & collision validation.
        </p>
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-xs font-bold animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Scan Error Notification */}
      {scanError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-xs font-bold animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{scanError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Product & Receiving Configuration */}
        <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card space-y-4">
          <h2 className="text-sm font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
            Intake Configuration
          </h2>

          <div>
            <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
              Receiving Hub / Location
            </label>
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
              Product Model
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
            >
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name} ({prod.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
              Physical Condition
            </label>
            <select
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value as DeviceCondition)}
              className="w-full px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
            >
              <option value="NEW">Brand New (Sealed)</option>
              <option value="OPEN_BOX">Open Box (Pristine)</option>
              <option value="USED_EXCELLENT">UK-Used (Grade A)</option>
              <option value="USED_GOOD">UK-Used (Grade B)</option>
              <option value="REFURBISHED">Refurbished / Serviced</option>
            </select>
          </div>

          {selectedProduct && (
            <div className="p-3.5 rounded-xl bg-brand-cream/40 border border-brand-gray-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-brand-gray-500 font-medium">Default Cost:</span>
                <span className="font-bold text-brand-charcoal font-heading">
                  ₦{selectedProduct.defaultCostPrice.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-gray-500 font-medium">Retail Price:</span>
                <span className="font-bold text-brand-olive-dark font-heading">
                  ₦{selectedProduct.defaultSellingPrice.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right 2 Columns: Fast Barcode/IMEI Scanner Input & Batch Grid */}
        <div className="lg:col-span-2 space-y-4">
          {/* Rapid Scan Box */}
          <div className="bg-white p-6 rounded-2xl border border-brand-gray-200 shadow-card">
            <div className="flex items-center gap-2 mb-2">
              <ScanLine className="w-5 h-5 text-brand-blue animate-pulse" />
              <h2 className="text-sm font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
                Rapid Scanner Input
              </h2>
            </div>
            <p className="text-xs text-brand-gray-500 mb-4 font-medium">
              Plug in a barcode scanner or type a 14/15-digit IMEI and press Enter.
            </p>

            <form onSubmit={handleAddImei} className="flex gap-3">
              <input
                type="text"
                autoFocus
                value={currentInputImei}
                onChange={(e) => setCurrentInputImei(e.target.value)}
                placeholder="Scan or type IMEI (e.g. 356938112049182)..."
                className="flex-1 px-4 py-3 bg-brand-gray-50 rounded-xl border border-brand-gray-300 font-mono text-sm font-bold text-brand-charcoal focus:bg-white focus:outline-none focus:border-brand-blue transition-all"
              />
              <ImeiScanButton onScan={(imei) => handleAddImei(undefined, imei)} />
              <button
                type="submit"
                className="px-6 py-3 bg-brand-blue hover:bg-brand-blue-hover text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add IMEI</span>
              </button>
            </form>
          </div>

          {/* Scanned Batch Queue */}
          <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
            <div className="p-4 border-b border-brand-gray-100 flex items-center justify-between bg-brand-cream/20">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
                  Scanned Batch List
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive text-white">
                  {scannedImeis.length} Units Ready
                </span>
              </div>
              {scannedImeis.length > 0 && (
                <button
                  onClick={() => setScannedImeis([])}
                  className="text-xs text-red-600 hover:text-red-700 font-bold"
                >
                  Clear List
                </button>
              )}
            </div>

            <div className="max-h-[300px] overflow-y-auto divide-y divide-brand-gray-100 p-2">
              {scannedImeis.length === 0 ? (
                <div className="py-12 text-center text-brand-gray-400 text-xs">
                  No IMEIs scanned yet. Ready for first scan.
                </div>
              ) : (
                scannedImeis.map((imei, idx) => (
                  <div
                    key={imei}
                    className="p-3 flex items-center justify-between hover:bg-brand-gray-50 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold text-brand-gray-400 font-mono w-6">
                        #{scannedImeis.length - idx}
                      </span>
                      <span className="font-mono font-bold text-xs text-brand-blue">{imei}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Luhn Valid ✓
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveImei(imei)}
                      className="p-1 rounded-lg hover:bg-red-50 text-brand-gray-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Confirm Intake Action */}
            <div className="p-4 border-t border-brand-gray-100 bg-brand-gray-50 flex items-center justify-between">
              <span className="text-xs text-brand-gray-500 font-medium">
                Total: <strong>{scannedImeis.length} units</strong> will be registered to {locations.find((l) => l.id === selectedLocationId)?.name}
              </span>
              <button
                disabled={scannedImeis.length === 0}
                onClick={handleConfirmIntake}
                className="px-6 py-2.5 rounded-xl bg-brand-olive hover:bg-brand-olive-hover disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Goods Receipt (GRN)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
