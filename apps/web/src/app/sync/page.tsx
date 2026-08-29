'use client';

import React, { useState } from 'react';
import {
  RefreshCw,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Database,
  ArrowRight,
  ShieldAlert,
  Play,
} from 'lucide-react';
import { useOfflineSync } from '@/offline/useOfflineSync';
import { enqueueOfflineOperation } from '@/offline/sync-engine';
import { useAppStore } from '@/lib/store';

export default function SyncPage() {
  const {
    isOnline,
    isSyncing,
    pendingCount,
    conflictCount,
    syncQueue,
    conflicts,
    lastSyncTime,
    triggerSync,
    toggleSimulatedOffline,
    resolveConflict,
  } = useOfflineSync();

  const pendingConflicts = conflicts.filter((c) => c.resolutionStatus === 'PENDING_REVIEW');
  const { currentLocationId } = useAppStore();

  const [testImei, setTestImei] = useState('356938112049999');

  const handleSimulateOfflineScan = async (simulateConflict = false) => {
    await enqueueOfflineOperation(
      'OFFLINE_RECEIVE_DEVICE',
      {
        imei1: testImei,
        productId: 'prod-ip15pm',
        locationId: currentLocationId,
        condition: 'NEW',
        simulateConflict,
      },
      {
        organizationId: 'org-abutwins-01',
        locationId: currentLocationId,
        userId: 'usr-admin-01',
        userName: 'Alhaji Abubakar',
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Offline Queue & Conflict Resolution Studio
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Monitor client IndexedDB operations, simulate network outages, and resolve state collisions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleSimulatedOffline}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 animate-pulse'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>{isOnline ? 'Online (Connected)' : 'Simulated Offline Mode'}</span>
          </button>

          <button
            onClick={triggerSync}
            disabled={isSyncing || !isOnline}
            className="px-5 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-40 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Synchronizing...' : 'Run Sync Engine'}</span>
          </button>
        </div>
      </div>

      {/* Offline Testing Tools Bar */}
      <div className="bg-white p-5 rounded-2xl border border-brand-gray-200 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
            Offline Operation Simulator
          </h2>
          <p className="text-xs text-brand-gray-500 mt-0.5">
            Inject mock transactions into local IndexedDB while offline to verify zero data loss.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => handleSimulateOfflineScan(false)}
            className="px-3.5 py-2 rounded-xl bg-brand-gray-100 hover:bg-brand-gray-200 text-brand-charcoal text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-brand-blue" />
            <span>Enqueue Normal Offline Scan</span>
          </button>
          <button
            onClick={() => handleSimulateOfflineScan(true)}
            className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
            <span>Enqueue Conflict Collision Test</span>
          </button>
        </div>
      </div>

      {/* Conflicts Studio (If any) */}
      {pendingConflicts.length > 0 && (
        <div className="bg-red-50/70 rounded-2xl border border-red-200 p-6 space-y-4 shadow-card animate-in fade-in">
          <div className="flex items-center gap-2 text-red-800">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
            <h2 className="text-base font-extrabold font-heading">
              Action Required: Detected Synchronization Conflicts ({pendingConflicts.length})
            </h2>
          </div>
          <p className="text-xs text-red-700">
            The server prevented automatic overwrite because another terminal modified this device while this client was offline.
          </p>

          <div className="space-y-3">
            {pendingConflicts.map((c, idx) => (
              <div
                key={c.id || idx}
                className="bg-white p-4 rounded-xl border border-red-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs shadow-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-red-600">{c.operationId}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                      {c.conflictType}
                    </span>
                  </div>
                  <p className="text-brand-gray-600">
                    Client wanted: <strong className="font-mono">{JSON.stringify(c.clientPayload)}</strong>
                  </p>
                  <p className="text-brand-gray-600">
                    Authoritative Server State: <strong className="font-mono">{JSON.stringify(c.serverState)}</strong>
                  </p>
                </div>

                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => c.id != null && resolveConflict(c.id, 'ACCEPTED_SERVER')}
                    className="px-3.5 py-1.5 rounded-lg bg-brand-gray-100 text-brand-charcoal font-bold hover:bg-brand-gray-200"
                  >
                    Accept Server State
                  </button>
                  <button
                    onClick={() => c.id != null && resolveConflict(c.id, 'OVERRIDDEN_CLIENT')}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700"
                  >
                    Supervisor Override
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending & Synced Operations Queue Table */}
      <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
        <div className="p-4 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-blue" />
            <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
              Local IndexedDB Transaction Ledger ({syncQueue.length})
            </span>
          </div>
          <span className="text-xs text-brand-gray-500 font-medium">
            Pending: <strong>{pendingCount}</strong> | Last Sync: {lastSyncTime || 'Never'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-brand-gray-50 border-b border-brand-gray-200 text-brand-gray-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Operation ID</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Payload Summary</th>
                <th className="py-3 px-4">Client Timestamp</th>
                <th className="py-3 px-4 text-center">Sync Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-gray-100 font-medium">
              {syncQueue.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-brand-gray-400">
                    No local transactions in queue. All operations synchronized with cloud database.
                  </td>
                </tr>
              ) : (
                syncQueue.map((op) => (
                  <tr key={op.operationId} className="hover:bg-brand-gray-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-blue">
                      {op.operationId}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-charcoal">
                      {op.operationType}
                    </td>
                    <td className="py-3.5 px-4 text-brand-gray-600 font-mono text-[11px] truncate max-w-xs">
                      {JSON.stringify(op.payload)}
                    </td>
                    <td className="py-3.5 px-4 text-brand-gray-400 text-[11px]">
                      {new Date(op.createdAtClient).toLocaleTimeString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          op.syncStatus === 'SYNCED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : op.syncStatus === 'CONFLICT'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                        }`}
                      >
                        {op.syncStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
