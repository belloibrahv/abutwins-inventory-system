'use client';

import React, { useState } from 'react';
import {
  Truck,
  ArrowRight,
  Plus,
  CheckCircle2,
  AlertTriangle,
  PackageCheck,
  Building2,
  ScanLine,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Transfer } from '@abutwins/types';

export default function TransfersPage() {
  const { transfers, locations, devices, createTransfer, receiveTransfer, currentLocationId } =
    useAppStore();

  const [isCreating, setIsCreating] = useState(false);
  const [fromLocationId, setFromLocationId] = useState(currentLocationId);
  const [toLocationId, setToLocationId] = useState(
    locations.find((l) => l.id !== currentLocationId)?.id || locations[1]?.id || ''
  );
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);
  const [transferNotes, setTransferNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Destination Receive Modal State
  const [receivingTransfer, setReceivingTransfer] = useState<Transfer | null>(null);
  const [scannedReceiveImeis, setScannedReceiveImeis] = useState<string[]>([]);
  const [receiveInputImei, setReceiveInputImei] = useState('');

  // Available devices in selected source warehouse
  const availableSourceDevices = devices.filter(
    (d) => d.currentLocationId === fromLocationId && (d.status === 'AVAILABLE' || d.status === 'AT_STORE')
  );

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDeviceIds.length === 0 || fromLocationId === toLocationId) return;

    const result = createTransfer({
      fromLocationId,
      toLocationId,
      deviceIds: selectedDeviceIds,
      notes: transferNotes,
    });
    if (result.error || !result.transfer) {
      setFormError(result.error || 'Transfer could not be created.');
      return;
    }

    setIsCreating(false);
    setSelectedDeviceIds([]);
    setTransferNotes('');
    setFormError('');
  };

  const handleToggleDeviceSelect = (id: string) => {
    setSelectedDeviceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddReceiveImei = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = receiveInputImei.trim();
    if (!clean) return;
    if (!scannedReceiveImeis.includes(clean)) {
      setScannedReceiveImeis((prev) => [...prev, clean]);
    }
    setReceiveInputImei('');
  };

  const handleConfirmReceive = () => {
    if (!receivingTransfer) return;
    receiveTransfer(receivingTransfer.id, scannedReceiveImeis);
    setReceivingTransfer(null);
    setScannedReceiveImeis([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Inter-Location Transfer Hub
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Request, approve, dispatch, then scan at destination. Devices stay on the shelf until a manager approves.
          </p>
        </div>
        <button
          onClick={() => {
            setIsCreating(true);
            setFormError('');
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold transition-all shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Request Transfer</span>
        </button>
      </div>

      {/* Transfers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {transfers.map((transfer) => {
          const isPendingReceipt = transfer.status === 'IN_TRANSIT' || transfer.status === 'DISPATCHED';
          const isDiscrepant = transfer.status === 'DISCREPANCY';
          const isDraft = transfer.status === 'DRAFT';

          return (
            <div
              key={transfer.id}
              className="bg-white rounded-2xl border border-brand-gray-200 shadow-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono font-bold text-xs text-brand-blue">
                    {transfer.referenceNumber}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      transfer.status === 'RECEIVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isDiscrepant
                        ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                        : isDraft
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : transfer.status === 'CANCELLED'
                        ? 'bg-brand-gray-100 text-brand-gray-500 border-brand-gray-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {transfer.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="space-y-2 mb-4 text-xs">
                  <div className="flex items-center gap-2 font-bold text-brand-charcoal">
                    <span>{transfer.fromLocationName}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-gray-400" />
                    <span className="text-brand-blue">{transfer.toLocationName}</span>
                  </div>
                  <p className="text-brand-gray-500">
                    Units: <strong>{transfer.totalExpectedUnits} Expected</strong> (
                    {transfer.totalReceivedUnits} Received)
                  </p>
                  <p className="text-[11px] text-brand-gray-400">
                    Dispatched: {new Date(transfer.createdAt).toLocaleString()}
                  </p>
                </div>

                {/* Device List summary */}
                <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-100 space-y-1 text-xs mb-4">
                  {transfer.devices.map((d) => (
                    <div key={d.deviceId} className="flex justify-between text-[11px]">
                      <span className="text-brand-charcoal font-medium truncate max-w-[160px]">
                        {d.productName}
                      </span>
                      <span className="font-mono font-bold text-brand-blue">{d.imei1}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action */}
              {isDraft && (
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-medium border border-blue-200">
                  Awaiting manager approval. Devices remain at origin until approved.
                </div>
              )}

              {isPendingReceipt && (
                <button
                  onClick={() => {
                    setReceivingTransfer(transfer);
                    setScannedReceiveImeis([]);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-brand-olive hover:bg-brand-olive-hover text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Scan & Receive at Destination</span>
                </button>
              )}

              {isDiscrepant && (
                <div className="p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-medium border border-red-200">
                  ⚠️ {transfer.discrepancyNotes}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create Transfer Modal */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-brand-gray-100 flex items-center justify-between bg-brand-cream/30">
              <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                Dispatch Inter-Location Transfer
              </h2>
              <button
                onClick={() => setIsCreating(false)}
                className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTransfer} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
                    From Origin Hub
                  </label>
                  <select
                    value={fromLocationId}
                    onChange={(e) => {
                      setFromLocationId(e.target.value);
                      setSelectedDeviceIds([]);
                    }}
                    className="w-full p-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
                    To Destination Hub
                  </label>
                  <select
                    value={toLocationId}
                    onChange={(e) => setToLocationId(e.target.value)}
                    className="w-full p-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
                  >
                    {locations
                      .filter((loc) => loc.id !== fromLocationId)
                      .map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
                  Select Devices to Dispatch ({availableSourceDevices.length} available at origin)
                </label>
                <div className="max-h-48 overflow-y-auto border border-brand-gray-200 rounded-xl divide-y divide-brand-gray-100 p-2">
                  {availableSourceDevices.length === 0 ? (
                    <div className="py-6 text-center text-xs text-brand-gray-400">
                      No available devices at this location.
                    </div>
                  ) : (
                    availableSourceDevices.map((dev) => (
                      <label
                        key={dev.id}
                        className="flex items-center gap-3 p-2 hover:bg-brand-gray-50 rounded-lg cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDeviceIds.includes(dev.id)}
                          onChange={() => handleToggleDeviceSelect(dev.id)}
                          className="rounded text-brand-blue focus:ring-brand-blue"
                        />
                        <div className="flex-1">
                          <span className="font-bold text-brand-charcoal">{dev.productName}</span>
                          <span className="ml-2 font-mono text-brand-blue font-bold">
                            {dev.imei1}
                          </span>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1.5">
                  Transfer Dispatch Notes
                </label>
                <textarea
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="e.g. Stock replenishment for weekend sale promotion..."
                  rows={2}
                  className="w-full p-3 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs text-brand-charcoal focus:outline-none focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl bg-brand-gray-100 text-brand-charcoal text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedDeviceIds.length === 0}
                  className="px-6 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-40 text-white text-xs font-bold shadow-sm"
                >
                  Dispatch {selectedDeviceIds.length} Unit(s) for Approval
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Destination Receive Scanner Modal */}
      {receivingTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                  Confirm Destination Arrival
                </h2>
                <p className="text-xs text-brand-blue font-mono">
                  {receivingTransfer.referenceNumber}
                </p>
              </div>
              <button
                onClick={() => setReceivingTransfer(null)}
                className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <form onSubmit={handleAddReceiveImei} className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={receiveInputImei}
                  onChange={(e) => setReceiveInputImei(e.target.value)}
                  placeholder="Scan arrived IMEI..."
                  className="flex-1 px-3.5 py-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-300 font-mono text-xs font-bold text-brand-charcoal focus:outline-none focus:border-brand-blue"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-brand-olive text-white rounded-xl text-xs font-bold hover:bg-brand-olive-hover shrink-0"
                >
                  Scan
                </button>
              </form>

              {/* Expected vs Scanned List */}
              <div className="border border-brand-gray-200 rounded-xl divide-y divide-brand-gray-100 p-2 text-xs">
                {receivingTransfer.devices.map((d) => {
                  const isScanned = scannedReceiveImeis.includes(d.imei1);
                  return (
                    <div key={d.deviceId} className="p-2 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-brand-charcoal">{d.productName}</div>
                        <div className="font-mono text-brand-blue text-[11px]">{d.imei1}</div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isScanned
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isScanned ? 'Received ✓' : 'Pending Scan'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {scannedReceiveImeis.length !== receivingTransfer.totalExpectedUnits && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>
                    Discrepancy Warning: {scannedReceiveImeis.length} of {receivingTransfer.totalExpectedUnits} devices scanned.
                  </span>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <button
                  onClick={() => setReceivingTransfer(null)}
                  className="px-4 py-2 rounded-xl bg-brand-gray-100 text-brand-charcoal text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmReceive}
                  className="px-6 py-2 rounded-xl bg-brand-olive hover:bg-brand-olive-hover text-white text-xs font-bold shadow-sm flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finalize Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
