import type { StateStorage } from 'zustand/middleware';
import { offlineDb } from '@/offline/db';

export const dexieStateStorage: StateStorage = {
  getItem: async (name) => {
    if (typeof window === 'undefined') return null;
    const row = await offlineDb.appState.get(name);
    return row?.value ?? null;
  },
  setItem: async (name, value) => {
    if (typeof window === 'undefined') return;
    await offlineDb.appState.put({ id: name, value });
  },
  removeItem: async (name) => {
    if (typeof window === 'undefined') return;
    await offlineDb.appState.delete(name);
  },
};

export const MFA_STORAGE_KEY = 'ateop-mfa-enabled';
export const MFA_DEMO_OTP = '202626';

export function isMfaEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(MFA_STORAGE_KEY) !== 'off';
}

export function setMfaEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MFA_STORAGE_KEY, enabled ? 'on' : 'off');
}
