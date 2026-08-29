'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Smartphone,
  Search,
  Filter,
  ShieldCheck,
  History,
  MapPin,
  Calendar,
  X,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { downloadCsv } from '@/lib/whatsapp';
import type { Device, DeviceStatus, DeviceCondition } from '@abutwins/types';

function DevicesContent() {
  const searchParams = useSearchParams();
  const initialImei = searchParams.get('imei') || '';

  const { devices, deviceHistories, locations } = useAppStore();
  const [searchQuery, setSearchQuery] = useState(initialImei);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);

  // Filter devices
  const filteredDevices = devices.filter((d) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      d.imei1.toLowerCase().includes(query) ||
      d.imei2?.toLowerCase().includes(query) ||
      d.serialNumber?.toLowerCase().includes(query) ||
      d.productName.toLowerCase().includes(query) ||
      d.productSku.toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
    const matchesCondition = conditionFilter === 'ALL' || d.condition === conditionFilter;

    return matchesSearch && matchesStatus && matchesCondition;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Serialized Device Registry
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Exact IMEI 1, IMEI 2, Serial Number and physical device lifecycle records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="md-btn-tonal text-xs py-2 px-3"
            onClick={() => {
              const rows = devices.flatMap((device) => {
                const history = deviceHistories[device.id] || [];
                if (!history.length) {
                  return [
                    {
                      imei: device.imei1,
                      product: device.productName,
                      event: 'REGISTERED',
                      status: device.status,
                      hub: device.currentLocationName,
                      at: device.createdAt,
                    },
                  ];
                }
                return history.map((entry: { eventType?: string; toStatus?: string; toLocationName?: string; timestamp?: string }) => ({
                  imei: device.imei1,
                  product: device.productName,
                  event: entry.eventType || '',
                  status: entry.toStatus || device.status,
                  hub: entry.toLocationName || device.currentLocationName,
                  at: entry.timestamp || device.createdAt,
                }));
              });
              downloadCsv('abutwins-imei-history.csv', rows);
            }}
          >
            Export IMEI history
          </button>
          <span className="px-3 py-1 rounded-full bg-brand-blue/10 text-brand-blue font-bold text-xs">
            {filteredDevices.length} Tracked Units
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-brand-gray-200 shadow-card flex flex-col md:flex-row gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-brand-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search IMEI 1, IMEI 2, Serial or Model..."
            className="w-full pl-10 pr-4 py-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-medium text-brand-charcoal focus:bg-white focus:outline-none focus:border-brand-blue transition-all"
          />
        </div>

        {/* Status Filter */}
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="AT_STORE">AT STORE</option>
            <option value="IN_TRANSIT">IN TRANSIT</option>
            <option value="SOLD">SOLD</option>
            <option value="RETURNED">RETURNED</option>
            <option value="REPAIRING">REPAIRING</option>
            <option value="DAMAGED">DAMAGED</option>
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="px-3 py-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Conditions</option>
            <option value="NEW">Brand New</option>
            <option value="OPEN_BOX">Open Box</option>
            <option value="USED_EXCELLENT">UK-Used (Grade A)</option>
            <option value="USED_GOOD">UK-Used (Grade B)</option>
            <option value="REFURBISHED">Refurbished</option>
            <option value="DEFECTIVE">Defective</option>
          </select>
        </div>
      </div>

      {/* Device Table */}
      <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-brand-cream/30 border-b border-brand-gray-200 text-brand-charcoal font-extrabold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4">Device / SKU</th>
                <th className="py-3.5 px-4">IMEI 1</th>
                <th className="py-3.5 px-4">Serial Number</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Condition</th>
                <th className="py-3.5 px-4">Current Hub</th>
                <th className="py-3.5 px-4 text-right">Selling Price</th>
                <th className="py-3.5 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-gray-100 font-medium">
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-brand-gray-400">
                    No devices match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredDevices.map((dev) => (
                  <tr
                    key={dev.id}
                    onClick={() => setSelectedDevice(dev)}
                    className="hover:bg-brand-blue/5 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-brand-charcoal">{dev.productName}</div>
                      <div className="text-[10px] text-brand-gray-400 font-mono">{dev.productSku}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-brand-blue">{dev.imei1}</td>
                    <td className="py-3 px-4 font-mono text-brand-gray-600">
                      {dev.serialNumber || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue/10 text-brand-blue border border-brand-blue/20">
                        {dev.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive/15 text-brand-olive-dark">
                        {dev.condition}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-brand-charcoal font-semibold">
                      {dev.currentLocationName}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-brand-charcoal font-heading">
                      ₦{dev.sellingPrice.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button className="px-3 py-1 rounded-lg bg-brand-gray-100 hover:bg-brand-blue hover:text-white text-[11px] font-bold text-brand-charcoal transition-all">
                        History
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Device History & Details Drawer Modal */}
      {selectedDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-xl h-full max-h-[95vh] rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 border-b border-brand-gray-100 bg-brand-cream/30 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-blue text-white">
                    {selectedDevice.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive text-white">
                    {selectedDevice.condition}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold font-heading text-brand-charcoal">
                  {selectedDevice.productName}
                </h2>
                <p className="text-xs text-brand-gray-500 font-mono mt-0.5">
                  IMEI 1: <strong className="text-brand-blue">{selectedDevice.imei1}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedDevice(null)}
                className="p-1.5 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Specs & Identifiers Card */}
              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-brand-gray-50 border border-brand-gray-200 text-xs">
                <div>
                  <span className="text-brand-gray-400 font-bold uppercase text-[10px]">Location</span>
                  <p className="font-bold text-brand-charcoal mt-0.5">{selectedDevice.currentLocationName}</p>
                </div>
                <div>
                  <span className="text-brand-gray-400 font-bold uppercase text-[10px]">Serial Number</span>
                  <p className="font-mono font-bold text-brand-charcoal mt-0.5">{selectedDevice.serialNumber || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-brand-gray-400 font-bold uppercase text-[10px]">Cost Price</span>
                  <p className="font-bold text-brand-charcoal mt-0.5">₦{selectedDevice.costPrice.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-brand-gray-400 font-bold uppercase text-[10px]">Selling Price</span>
                  <p className="font-bold text-brand-olive-dark mt-0.5">₦{selectedDevice.sellingPrice.toLocaleString()}</p>
                </div>
              </div>

              {/* Immutable Movement History Timeline */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <History className="w-4 h-4 text-brand-blue" />
                  <h3 className="text-sm font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
                    Immutable Movement Trail
                  </h3>
                </div>

                <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-brand-gray-200 pl-8">
                  {/* Generate timeline from device history or fallback */}
                  {(deviceHistories[selectedDevice.id] || [
                    {
                      id: 'dh-init',
                      eventType: 'RECEIVED',
                      toStatus: selectedDevice.status,
                      toLocationName: selectedDevice.currentLocationName,
                      actorUserName: 'Alhaji Abubakar',
                      timestamp: selectedDevice.createdAt,
                      notes: 'Initial Goods Receipt intake and IMEI registration.',
                    },
                  ]).map((entry, idx) => (
                    <div key={entry.id || idx} className="relative">
                      <div className="absolute -left-8 top-1.5 w-4 h-4 rounded-full bg-brand-blue border-2 border-white shadow-xs" />
                      <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-200">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-brand-blue">{entry.eventType}</span>
                          <span className="text-[10px] text-brand-gray-400">
                            {new Date(entry.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-brand-charcoal font-medium mt-1">
                          Hub: <strong>{entry.toLocationName || selectedDevice.currentLocationName}</strong>
                        </p>
                        {entry.referenceCode && (
                          <p className="text-[11px] text-brand-gray-500 font-mono">
                            Ref: {entry.referenceCode}
                          </p>
                        )}
                        <p className="text-[11px] text-brand-gray-500 mt-1 italic">
                          Staff: {entry.actorUserName} {entry.notes && `• "${entry.notes}"`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DevicesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-brand-gray-400">Loading device registry...</div>}>
      <DevicesContent />
    </Suspense>
  );
}
