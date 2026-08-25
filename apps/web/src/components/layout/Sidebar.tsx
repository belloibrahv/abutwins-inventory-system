'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Smartphone,
  PackagePlus,
  ArrowLeftRight,
  ShoppingCart,
  RotateCcw,
  Wrench,
  Boxes,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useOfflineSync } from '@/offline/useOfflineSync';

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { pendingCount, conflictCount } = useOfflineSync();

  const navItems = [
    { label: 'Dashboard', href: '/', icon: LayoutDashboard },
    { label: 'Devices & IMEI', href: '/devices', icon: Smartphone },
    { label: 'Stock Receiving', href: '/receiving', icon: PackagePlus },
    { label: 'Transfers', href: '/transfers', icon: ArrowLeftRight },
    { label: 'Sales & POS', href: '/sales', icon: ShoppingCart },
    { label: 'Returns & RMA', href: '/returns', icon: RotateCcw },
    { label: 'Repairs & QC', href: '/repairs', icon: Wrench },
    { label: 'Inventory & Counts', href: '/inventory', icon: Boxes },
    { label: 'Audit Trail', href: '/audit', icon: ShieldCheck },
    {
      label: 'Offline & Sync',
      href: '/sync',
      icon: RefreshCw,
      badge: conflictCount > 0 ? `${conflictCount} conflict` : pendingCount > 0 ? `${pendingCount}` : undefined,
      badgeVariant: conflictCount > 0 ? 'conflict' : 'pending',
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-brand-gray-200 flex flex-col shrink-0 min-h-screen">
      {/* Brand Subheader */}
      <div className="px-6 py-4 border-b border-brand-gray-100 bg-brand-cream/40 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-brand-blue-dark">
            Operations Core
          </span>
          <p className="text-xs text-brand-gray-500 font-medium">Lagos Central Node</p>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-olive text-white tracking-wide">
          v1.0
        </span>
      </div>

      {/* Nav List */}
      <nav className="p-3 space-y-1 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-brand-blue text-white shadow-sm'
                  : 'text-brand-charcoal hover:bg-brand-gray-100 hover:text-brand-blue'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-brand-cream' : 'text-brand-gray-500 group-hover:text-brand-blue'
                  }`}
                />
                <span>{item.label}</span>
              </div>

              {item.badge && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    item.badgeVariant === 'conflict'
                      ? 'bg-red-500 text-white animate-pulse'
                      : 'bg-brand-olive text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Warehouse Status Card */}
      <div className="p-4 m-3 rounded-xl bg-brand-blue/5 border border-brand-blue/10">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-2 h-2 rounded-full bg-brand-olive animate-pulse" />
          <span className="text-xs font-bold text-brand-blue-dark">Authoritative Node</span>
        </div>
        <p className="text-[11px] text-brand-gray-600 leading-tight">
          Every physical movement requires digital serialization.
        </p>
      </div>
    </aside>
  );
};
