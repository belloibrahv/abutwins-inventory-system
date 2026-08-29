'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useOfflineSync } from '@/offline/useOfflineSync';
import { canAccessRoute } from '@/lib/rbac';
import { useAppStore } from '@/lib/store';

interface NavItem {
  label: string;
  href: string;
  icon: string;
  badge?: string | number;
  badgeVariant?: 'default' | 'alert' | 'success';
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { pendingCount, conflictCount } = useOfflineSync();
  const pendingApprovals = useAppStore((s) => s.approvals.filter((a) => a.status === 'PENDING').length);
  const [collapsed, setCollapsed] = useState(false);
  const role = session?.user?.role;

  const navGroups: NavGroup[] = [
    {
      label: 'Command Center',
      items: [{ label: 'Dashboard', href: '/', icon: 'space_dashboard' }],
    },
    {
      label: 'Operations',
      items: [
        { label: 'Devices & IMEI', href: '/devices', icon: 'smartphone' },
        { label: 'Stock Receiving', href: '/receiving', icon: 'move_to_inbox' },
        { label: 'Transfers', href: '/transfers', icon: 'swap_horiz' },
        { label: 'Inventory Counts', href: '/inventory', icon: 'inventory_2' },
      ],
    },
    {
      label: 'Commerce',
      items: [
        { label: 'Sales & POS', href: '/sales', icon: 'point_of_sale' },
        { label: 'Swap Deals', href: '/swaps', icon: 'currency_exchange' },
        { label: 'Returns & RMA', href: '/returns', icon: 'assignment_return' },
        { label: 'Repairs & QC', href: '/repairs', icon: 'build' },
        { label: 'Purchases', href: '/purchases', icon: 'shopping_cart' },
      ],
    },
    {
      label: 'Relationships',
      items: [
        { label: 'Customers', href: '/customers', icon: 'people' },
        { label: 'Suppliers', href: '/suppliers', icon: 'local_shipping' },
      ],
    },
    {
      label: 'Finance',
      items: [
        { label: 'Expenses & Ledger', href: '/expenses', icon: 'account_balance_wallet' },
        { label: 'Accounting', href: '/accounting', icon: 'account_balance' },
        { label: 'Financial Reports', href: '/reports', icon: 'bar_chart' },
      ],
    },
    {
      label: 'Management',
      items: [
        { label: 'Branches', href: '/branches', icon: 'store' },
        { label: 'Approvals', href: '/approvals', icon: 'approval', badge: pendingApprovals > 0 ? pendingApprovals : undefined, badgeVariant: 'alert' },
        { label: 'Audit Trail', href: '/audit', icon: 'security' },
      ],
    },
    {
      label: 'System',
      items: [
        {
          label: 'Offline & Sync',
          href: '/sync',
          icon: 'sync',
          badge: conflictCount > 0 ? `${conflictCount} conflict` : pendingCount > 0 ? pendingCount : undefined,
          badgeVariant: conflictCount > 0 ? 'alert' : 'default',
        },
        { label: 'Settings', href: '/settings', icon: 'settings' },
      ],
    },
  ];

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => status === 'loading' || canAccessRoute(role, item.href)),
    }))
    .filter((group) => group.items.length > 0);

  const desktopCollapsed = collapsed;

  return (
    <aside
      className={`
        bg-white border-r border-brand-gray-200 flex flex-col shrink-0 transition-all duration-300 ease-in-out overflow-hidden
        fixed inset-y-0 left-0 z-50 md:static md:z-auto
        ${open ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        ${desktopCollapsed ? 'md:w-16' : 'md:w-[260px]'}
        w-[260px]
      `}
      style={{ boxShadow: 'var(--md-elevation-1)' }}
    >
      <div className="px-4 py-4 border-b border-brand-gray-100 bg-gradient-to-r from-brand-blue-dark to-brand-blue flex items-center gap-3 min-h-[64px]">
        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <span className="material-symbols-rounded text-white text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>inventory_2</span>
        </div>
        {(!desktopCollapsed || open) && (
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-widest text-blue-200 leading-none">Abu Twins</p>
            <p className="text-sm font-bold text-white truncate leading-tight">ATEOP Platform</p>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="ml-auto p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all shrink-0 md:hidden"
          aria-label="Close navigation"
        >
          <span className="material-symbols-rounded text-sm">close</span>
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all shrink-0 hidden md:block"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span className="material-symbols-rounded text-sm">{collapsed ? 'menu' : 'menu_open'}</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-brand-gray-400 mt-2 first:mt-0 ${desktopCollapsed ? 'md:hidden' : ''}`}>
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    title={desktopCollapsed ? item.label : undefined}
                    className={`flex items-center ${desktopCollapsed ? 'md:justify-center' : 'justify-between'} px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative ${
                      isActive
                        ? 'bg-brand-blue text-white shadow-sm'
                        : 'text-brand-gray-600 hover:bg-brand-blue/8 hover:text-brand-blue'
                    }`}
                  >
                    <div className={`flex items-center ${desktopCollapsed ? 'md:gap-0' : 'gap-3'} gap-3`}>
                      <span
                        className={`material-symbols-rounded text-[20px] shrink-0 transition-transform group-hover:scale-105 ${
                          isActive ? 'text-white' : 'text-brand-gray-400 group-hover:text-brand-blue'
                        }`}
                        style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        {item.icon}
                      </span>
                      <span className={desktopCollapsed ? 'md:hidden' : ''}>{item.label}</span>
                    </div>

                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold leading-none ${desktopCollapsed ? 'md:hidden' : ''} ${
                          item.badgeVariant === 'alert'
                            ? 'bg-red-500 text-white animate-pulse'
                            : item.badgeVariant === 'success'
                            ? 'bg-brand-olive text-white'
                            : 'bg-brand-gray-200 text-brand-gray-600'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {(!desktopCollapsed || open) && (
        <div className={`p-3 m-2 rounded-xl bg-brand-blue/5 border border-brand-blue/10 ${desktopCollapsed ? 'md:hidden' : ''}`}>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-brand-olive animate-pulse-dot" />
            <span className="text-[11px] font-bold text-brand-blue-dark">System Online</span>
          </div>
          <p className="text-[10px] text-brand-gray-500 leading-tight">
            Every transaction is serialized and immutably logged.
          </p>
        </div>
      )}
    </aside>
  );
};
