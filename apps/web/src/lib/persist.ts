import type { StateStorage } from 'zustand/middleware';
import { offlineDb } from '@/offline/db';
import { isPersistedOpsEnvelope } from './persistEnvelope';

export { isPersistedOpsEnvelope } from './persistEnvelope';

export const MFA_STORAGE_KEY = 'ateop-mfa-enabled';
export const MFA_DEMO_OTP = '202626';
export const OPS_CHANNEL = 'ateop-ops-sync';
export const LAST_BACKUP_KEY = 'ateop-last-backup-at';
export const LAST_BACKUP_WARN_MS = 24 * 60 * 60 * 1000;
const TAB_ID = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `tab-${Date.now()}`;

export const dexieStateStorage: StateStorage = {
  getItem: async (name) => {
    if (typeof window === 'undefined') return null;
    try {
      const row = await offlineDb.appState.get(name);
      const value = row?.value ?? null;
      if (!value || !isPersistedOpsEnvelope(value)) return null;
      return value;
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    if (typeof window === 'undefined') return;
    try {
      await offlineDb.appState.put({ id: name, value });
    } catch (error) {
      console.error('ATEOP persist write failed', error);
    }
  },
  removeItem: async (name) => {
    if (typeof window === 'undefined') return;
    try {
      await offlineDb.appState.delete(name);
    } catch {
      /* ignore */
    }
  },
};

export function isMfaEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(MFA_STORAGE_KEY) !== 'off';
}

export function setMfaEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MFA_STORAGE_KEY, enabled ? 'on' : 'off');
}

export function markOpsBackupExported(at = new Date().toISOString()): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LAST_BACKUP_KEY, at);
}

export function backupAgeMs(now = Date.now()): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(LAST_BACKUP_KEY);
  if (!raw) return null;
  const then = new Date(raw).getTime();
  if (Number.isNaN(then)) return null;
  return now - then;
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
