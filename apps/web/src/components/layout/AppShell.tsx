'use client';

import React from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { GlobalSearchModal } from '../search/GlobalSearchModal';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-brand-gray-50">
      <Header />
      <div className="flex-1 flex">
        <Sidebar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
      <GlobalSearchModal />
    </div>
  );
};
