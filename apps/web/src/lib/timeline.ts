import type { DeviceHistoryEntry, DeviceStatus } from '@abutwins/types';
import { newId } from './ops';

export function historyEntry(
  deviceId: string,
  eventType: string,
  toStatus: DeviceStatus,
  extras: Partial<DeviceHistoryEntry> = {}
): DeviceHistoryEntry {
  return {
    id: newId('dh'),
    deviceId,
    organizationId: 'org-abutwins-01',
    eventType,
    toStatus,
    actorUserId: extras.actorUserId || 'usr-admin-01',
    actorUserName: extras.actorUserName || 'Alhaji Abubakar',
    timestamp: new Date().toISOString(),
    ...extras,
  };
}

export function prependHistory(
  histories: Record<string, DeviceHistoryEntry[]>,
  deviceId: string,
  entry: DeviceHistoryEntry
): Record<string, DeviceHistoryEntry[]> {
  return {
    ...histories,
    [deviceId]: [entry, ...(histories[deviceId] ?? [])],
  };
}
