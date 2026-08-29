'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useAppStore } from '@/lib/store';
import { useOfflineSync } from '@/offline/useOfflineSync';
import { initialsFromName, roleLabel } from '@/lib/rbac';
import { timeAgo } from '@/lib/format';

const ROLE_COLORS: Record<string, string> = {
  CEO: 'bg-blue-600',
  BRANCH_MANAGER: 'bg-emerald-600',
  CASHIER: 'bg-violet-600',
  AUDITOR: 'bg-amber-600',
  ACCOUNTANT: 'bg-pink-600',
  SUPER_ADMIN: 'bg-red-600',
  VAULT_MANAGER: 'bg-teal-600',
  SALES_OFFICER: 'bg-indigo-600',
  ENGINEER: 'bg-orange-600',
};

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { data: session } = useSession();
  const { currentLocationId, locations, setCurrentLocationId, setSearchOpen, notifications, markNotificationRead, markAllNotificationsRead } = useAppStore();
  const { isOnline, isSyncing, pendingCount, conflictCount, toggleSimulatedOffline } = useOfflineSync();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const user = session?.user;
  const displayName = user?.name || 'Staff';
  const displayRole = user?.role || 'CEO';
  const initials = initialsFromName(displayName);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header
      className="h-16 bg-white border-b border-brand-gray-200 px-3 sm:px-4 flex items-center justify-between sticky top-0 z-30 gap-2"
      style={{ boxShadow: 'var(--md-elevation-1)' }}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-600"
          aria-label="Open navigation"
        >
          <span className="material-symbols-rounded text-2xl">menu</span>
        </button>

        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-gray-50 hover:bg-brand-gray-100 border border-brand-gray-200 text-sm text-brand-gray-500 transition-all group min-w-0 flex-1 sm:flex-none sm:min-w-[240px] md:min-w-[280px]"
        >
          <span className="material-symbols-rounded text-lg text-brand-gray-400 group-hover:text-brand-blue transition-colors">search</span>
          <span className="flex-1 text-left text-brand-gray-400 group-hover:text-brand-gray-600 truncate">
            Search IMEI, customer, invoice…
          </span>
          <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand-gray-200 text-brand-gray-500 text-[10px] font-mono">⌘K</kbd>
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={toggleSimulatedOffline}
          className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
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

        <div className="relative">
          <select
            value={currentLocationId}
            onChange={(e) => setCurrentLocationId(e.target.value)}
            className="appearance-none flex items-center gap-2 pl-2 sm:pl-3 pr-7 sm:pr-8 py-1.5 rounded-xl text-[10px] sm:text-xs font-semibold bg-brand-blue/8 text-brand-blue border border-brand-blue/20 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-blue/30 transition-all max-w-[120px] sm:max-w-[180px]"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
          <span className="material-symbols-rounded absolute right-2 top-1/2 -translate-y-1/2 text-brand-blue text-sm pointer-events-none">expand_more</span>
        </div>

        <div className="relative">
          <button
            onClick={() => { setNotifOpen(!notifOpen); setUserOpen(false); }}
            className="relative p-2 rounded-xl hover:bg-brand-gray-100 text-brand-gray-600 hover:text-brand-blue transition-all"
            aria-label="Notifications"
          >
            <span className="material-symbols-rounded text-xl">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div
                className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-brand-gray-200 z-50 overflow-hidden"
                style={{ boxShadow: 'var(--md-elevation-5)' }}
              >
                <div className="px-4 py-3 border-b border-brand-gray-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-charcoal">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs text-brand-blue font-medium"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-brand-gray-100 max-h-72 overflow-y-auto">
                  {notifications.length === 0 && (
                    <p className="px-4 py-6 text-xs text-brand-gray-400 text-center">No notifications</p>
                  )}
                  {notifications.map((n) => (
                    <Link
                      key={n.id}
                      href={n.href || '#'}
                      onClick={() => { markNotificationRead(n.id); setNotifOpen(false); }}
                      className={`flex items-start gap-3 px-4 py-3 hover:bg-brand-gray-50 cursor-pointer transition-colors ${n.isRead ? 'opacity-70' : ''}`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        n.type === 'APPROVAL_REQUEST' || n.type === 'OVERDUE_DEBT' ? 'bg-red-100' : n.type === 'LOW_STOCK' ? 'bg-amber-100' : 'bg-emerald-100'
                      }`}>
                        <span className={`material-symbols-rounded text-[16px] ${
                          n.type === 'APPROVAL_REQUEST' || n.type === 'OVERDUE_DEBT' ? 'text-red-700' : n.type === 'LOW_STOCK' ? 'text-amber-700' : 'text-emerald-700'
                        }`} style={{ fontVariationSettings: "'FILL' 1" }}>{n.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-brand-charcoal truncate">{n.title}</p>
                        <p className="text-[11px] text-brand-gray-500 truncate">{n.body}</p>
                      </div>
                      <span className="text-[10px] text-brand-gray-400 shrink-0">{timeAgo(n.createdAt)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => { setUserOpen(!userOpen); setNotifOpen(false); }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-brand-gray-100 transition-all"
          >
            <div className={`w-8 h-8 rounded-xl ${ROLE_COLORS[displayRole] || 'bg-brand-blue'} flex items-center justify-center`}>
              <span className="text-xs font-bold text-white">{initials}</span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-brand-charcoal leading-tight">{displayName}</p>
              <p className="text-[10px] text-brand-gray-400 leading-tight">{roleLabel(displayRole)}</p>
            </div>
            <span className="material-symbols-rounded text-brand-gray-400 text-sm hidden md:block">expand_more</span>
          </button>

          {userOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} />
              <div
                className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl border border-brand-gray-200 z-50 overflow-hidden"
                style={{ boxShadow: 'var(--md-elevation-5)' }}
              >
                <div className="px-4 py-3 border-b border-brand-gray-100">
                  <p className="text-sm font-bold text-brand-charcoal">{displayName}</p>
                  <p className="text-xs text-brand-gray-500">{roleLabel(displayRole)} · Abu Twins</p>
                  {user?.email && <p className="text-[10px] text-brand-gray-400 mt-0.5 truncate">{user.email}</p>}
                </div>
                <div className="p-1.5 space-y-0.5">
                  <Link
                    href="/settings"
                    onClick={() => setUserOpen(false)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-brand-gray-600 hover:bg-brand-gray-50 hover:text-brand-blue transition-all"
                  >
                    <span className="material-symbols-rounded text-[18px] text-brand-gray-400">settings</span>
                    Settings
                  </Link>
                  <Link
                    href="/audit"
                    onClick={() => setUserOpen(false)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-brand-gray-600 hover:bg-brand-gray-50 hover:text-brand-blue transition-all"
                  >
                    <span className="material-symbols-rounded text-[18px] text-brand-gray-400">security</span>
                    Audit Trail
                  </Link>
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
