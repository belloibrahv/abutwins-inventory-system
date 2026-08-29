'use client';

import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { useOfflineSync } from '@/offline/useOfflineSync';

const ROLE_COLORS: Record<string, string> = {
  CEO: 'bg-blue-600',
  BRANCH_MANAGER: 'bg-emerald-600',
  CASHIER: 'bg-violet-600',
  AUDITOR: 'bg-amber-600',
  ACCOUNTANT: 'bg-pink-600',
  SUPER_ADMIN: 'bg-red-600',
};

export const Header: React.FC = () => {
  const { currentLocationId, locations, setCurrentLocationId, setSearchOpen } = useAppStore();
  const { isOnline, isSyncing, pendingCount, conflictCount, triggerSync, toggleSimulatedOffline } = useOfflineSync();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const activeLocation = locations.find((l) => l.id === currentLocationId);

  // Mock user — replace with session.user in production
  const mockUser = { name: 'Alhaji Abubakar', role: 'CEO', initials: 'AA' };

  const notifications = [
    { id: 1, icon: 'inventory_2', title: 'Low stock alert', body: 'iPhone 15 Pro — 2 units remaining', time: '5m', type: 'warning' },
    { id: 2, icon: 'approval', title: 'Approval needed', body: 'Sale below minimum price — ₦840,000', time: '12m', type: 'alert' },
    { id: 3, icon: 'local_shipping', title: 'Transfer received', body: 'TR-2026-000184 received at Lagos Store', time: '1h', type: 'success' },
  ];

  return (
    <header
      className="h-16 bg-white border-b border-brand-gray-200 px-4 flex items-center justify-between sticky top-0 z-30"
      style={{ boxShadow: 'var(--md-elevation-1)' }}
    >
      {/* Left: Branch Selector */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-brand-gray-50 hover:bg-brand-gray-100 border border-brand-gray-200 text-sm text-brand-gray-500 transition-all group"
          style={{ minWidth: '280px' }}
        >
          <span className="material-symbols-rounded text-lg text-brand-gray-400 group-hover:text-brand-blue transition-colors">search</span>
          <span className="flex-1 text-left text-brand-gray-400 group-hover:text-brand-gray-600">Search IMEI, customer, invoice…</span>
          <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-gray-200 text-brand-gray-500 text-[10px] font-mono">⌘K</kbd>
        </button>
      </div>

      {/* Right: Status + Branch + Notifications + User */}
      <div className="flex items-center gap-2">
        {/* Online/Offline badge */}
        <button
          onClick={toggleSimulatedOffline}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
            conflictCount > 0
              ? 'bg-red-50 border-red-200 text-red-700'
              : !isOnline
              ? 'bg-amber-50 border-amber-200 text-amber-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
          title="Toggle offline simulation"
        >
          <span className={`material-symbols-rounded text-[16px] ${isSyncing ? 'animate-spin' : ''}`}>
            {isSyncing ? 'sync' : isOnline ? 'wifi' : 'wifi_off'}
          </span>
          <span className="hidden sm:inline">
            {conflictCount > 0 ? `${conflictCount} Conflicts` : !isOnline ? 'Offline' : pendingCount > 0 ? `${pendingCount} Pending` : 'Live'}
          </span>
        </button>

        {/* Branch Selector */}
        <div className="relative">
          <select
            value={currentLocationId}
            onChange={(e) => setCurrentLocationId(e.target.value)}
            className="appearance-none flex items-center gap-2 pl-3 pr-8 py-1.5 rounded-xl text-xs font-semibold bg-brand-blue/8 text-brand-blue border border-brand-blue/20 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-blue/30 transition-all"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
          <span className="material-symbols-rounded absolute right-2 top-1/2 -translate-y-1/2 text-brand-blue text-sm pointer-events-none">expand_more</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setNotifOpen(!notifOpen); setUserOpen(false); }}
            className="relative p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-600 hover:text-brand-blue transition-all"
          >
            <span className="material-symbols-rounded text-xl">notifications</span>
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-brand-gray-200 shadow-xl z-50 overflow-hidden"
                style={{ boxShadow: 'var(--md-elevation-5)' }}>
                <div className="px-4 py-3 border-b border-brand-gray-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-charcoal">Notifications</span>
                  <button className="text-xs text-brand-blue font-medium">Mark all read</button>
                </div>
                <div className="divide-y divide-brand-gray-100 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="flex items-start gap-3 px-4 py-3 hover:bg-brand-gray-50 cursor-pointer transition-colors">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        n.type === 'warning' ? 'bg-amber-100' : n.type === 'alert' ? 'bg-red-100' : 'bg-emerald-100'
                      }`}>
                        <span className={`material-symbols-rounded text-[16px] ${
                          n.type === 'warning' ? 'text-amber-700' : n.type === 'alert' ? 'text-red-700' : 'text-emerald-700'
                        }`} style={{ fontVariationSettings: "'FILL' 1" }}>{n.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-brand-charcoal truncate">{n.title}</p>
                        <p className="text-[11px] text-brand-gray-500 truncate">{n.body}</p>
                      </div>
                      <span className="text-[10px] text-brand-gray-400 shrink-0">{n.time}</span>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2 border-t border-brand-gray-100">
                  <button className="w-full text-xs text-brand-blue font-medium py-1">View all notifications</button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => { setUserOpen(!userOpen); setNotifOpen(false); }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-brand-gray-100 transition-all"
          >
            <div className={`w-8 h-8 rounded-xl ${ROLE_COLORS[mockUser.role] || 'bg-brand-blue'} flex items-center justify-center`}>
              <span className="text-xs font-bold text-white">{mockUser.initials}</span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-brand-charcoal leading-tight">{mockUser.name}</p>
              <p className="text-[10px] text-brand-gray-400 leading-tight">{mockUser.role}</p>
            </div>
            <span className="material-symbols-rounded text-brand-gray-400 text-sm hidden md:block">expand_more</span>
          </button>

          {userOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl border border-brand-gray-200 shadow-xl z-50 overflow-hidden"
                style={{ boxShadow: 'var(--md-elevation-5)' }}>
                <div className="px-4 py-3 border-b border-brand-gray-100">
                  <p className="text-sm font-bold text-brand-charcoal">{mockUser.name}</p>
                  <p className="text-xs text-brand-gray-500">{mockUser.role} · Abu Twins</p>
                </div>
                <div className="p-1.5 space-y-0.5">
                  {[
                    { icon: 'person', label: 'My Profile' },
                    { icon: 'settings', label: 'Settings', href: '/settings' },
                    { icon: 'security', label: 'Audit Trail', href: '/audit' },
                  ].map((item) => (
                    <button key={item.label} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-brand-gray-600 hover:bg-brand-gray-50 hover:text-brand-blue transition-all text-left">
                      <span className="material-symbols-rounded text-[18px] text-brand-gray-400">{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                  <div className="border-t border-brand-gray-100 mt-1 pt-1">
                    <button
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-all"
                      onClick={async () => {
                        const { signOut } = await import('next-auth/react');
                        await signOut({ callbackUrl: '/auth/login' });
                      }}
                    >
                      <span className="material-symbols-rounded text-[18px]">logout</span>
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
