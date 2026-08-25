'use client';

import React from 'react';
import {
  Search,
  Wifi,
  WifiOff,
  RefreshCw,
  Building2,
  Bell,
  UserCheck,
  ChevronDown,
} from 'lucide-react';
import { AbuTwinsLogo } from '../brand/Logo';
import { useAppStore } from '@/lib/store';
import { useOfflineSync } from '@/offline/useOfflineSync';

export const Header: React.FC = () => {
  const { currentLocationId, locations, setCurrentLocationId, setSearchOpen } = useAppStore();
  const { isOnline, isSyncing, pendingCount, conflictCount, triggerSync, toggleSimulatedOffline } =
    useOfflineSync();

  const activeLocation = locations.find((l) => l.id === currentLocationId);

  return (
    <header className="h-16 bg-white border-b border-brand-gray-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Left: Brand Logo & Organization */}
      <div className="flex items-center gap-6">
        <AbuTwinsLogo size="md" />

        {/* Location Selector */}
        <div className="relative flex items-center">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-gray-100 hover:bg-brand-gray-200 transition-colors cursor-pointer border border-brand-gray-300/60">
            <Building2 className="w-4 h-4 text-brand-blue" />
            <select
              value={currentLocationId}
              onChange={(e) => setCurrentLocationId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-brand-charcoal focus:outline-none cursor-pointer pr-4"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Center: Global Search Trigger */}
      <div className="flex-1 max-w-md mx-6">
        <button
          onClick={() => setSearchOpen(true)}
          className="w-full flex items-center justify-between px-4 py-2 rounded-xl bg-brand-gray-50 border border-brand-gray-200 hover:border-brand-blue/50 text-sm text-brand-gray-400 transition-all shadow-inner hover:bg-white group"
        >
          <div className="flex items-center gap-2.5">
            <Search className="w-4 h-4 text-brand-gray-400 group-hover:text-brand-blue transition-colors" />
            <span className="text-xs font-medium text-brand-gray-500">
              Scan IMEI, SKU, Serial, RMA or Customer...
            </span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-bold text-brand-gray-500 bg-white border border-brand-gray-200 rounded-md shadow-xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Sync Status, Offline Switch, Notifications, User */}
      <div className="flex items-center gap-4">
        {/* Offline Simulation / Online Badge */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSimulatedOffline}
            title="Click to toggle offline mode simulation"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100 animate-pulse'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline Mode</span>
              </>
            )}
          </button>

          {/* Sync Trigger Button */}
          <button
            onClick={triggerSync}
            disabled={isSyncing || !isOnline}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              conflictCount > 0
                ? 'bg-red-600 text-white hover:bg-red-700 animate-bounce'
                : pendingCount > 0
                ? 'bg-brand-olive text-white hover:bg-brand-olive-hover'
                : 'bg-brand-gray-100 text-brand-gray-600 hover:bg-brand-gray-200'
            }`}
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {isSyncing
                ? 'Syncing...'
                : conflictCount > 0
                ? `${conflictCount} Conflicts`
                : pendingCount > 0
                ? `Sync (${pendingCount})`
                : 'Synced'}
            </span>
          </button>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-brand-gray-200" />

        {/* User Badge */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-blue flex items-center justify-center text-white font-bold text-xs shadow-xs">
            AA
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-xs font-bold text-brand-charcoal leading-tight">Alhaji Abubakar</p>
            <span className="text-[10px] font-semibold text-brand-blue">SUPER_ADMIN</span>
          </div>
        </div>
      </div>
    </header>
  );
};
