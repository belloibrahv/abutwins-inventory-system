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
export const OPS_CHANNEL = 'ateop-ops-sync';
const TAB_ID = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `tab-${Date.now()}`;

export function isMfaEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(MFA_STORAGE_KEY) !== 'off';
}

export function setMfaEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MFA_STORAGE_KEY, enabled ? 'on' : 'off');
}

export function broadcastOpsChange(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(OPS_CHANNEL);
  channel.postMessage({ tab: TAB_ID, at: Date.now() });
  channel.close();
}

export function subscribeOpsChanges(onRemoteChange: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  const channel = new BroadcastChannel(OPS_CHANNEL);
  channel.onmessage = (event: MessageEvent<{ tab?: string }>) => {
    if (event.data?.tab === TAB_ID) return;
    onRemoteChange();
  };
  return () => channel.close();
}
