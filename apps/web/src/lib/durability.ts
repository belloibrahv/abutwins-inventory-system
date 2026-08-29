export type AuditContext = {
  tabletId: string;
  userAgent: string;
  ip: string;
};

export function readAuditContext(): AuditContext {
  if (typeof window === 'undefined') {
    return { tabletId: 'server', userAgent: 'server', ip: 'local' };
  }
  const key = 'ateop-tablet-id';
  let tabletId = localStorage.getItem(key);
  if (!tabletId) {
    tabletId = crypto.randomUUID ? crypto.randomUUID() : `tablet-${Date.now()}`;
    localStorage.setItem(key, tabletId);
  }
  return {
    tabletId,
    userAgent: navigator.userAgent.slice(0, 180),
    ip: 'browser',
  };
}

export function stampNewestAudit<T extends { actorDeviceId?: string; userAgent?: string; ip?: string }>(
  events: T[],
  ctx: AuditContext
): T[] {
  if (!events.length || events[0].actorDeviceId) return events;
  const head = { ...events[0], actorDeviceId: ctx.tabletId, userAgent: ctx.userAgent, ip: ctx.ip };
  return [head, ...events.slice(1)];
}

export function unsellableDeviceError(status: string | undefined): string | null {
  if (!status) return 'Device is not in the registry.';
  if (status === 'AVAILABLE' || status === 'AT_STORE') return null;
  return `CANNOT ALLOCATE: device is currently ${status}.`;
}

export const LOCAL_BACKUP_KEEP = 7;
export const RETAIN_AUDIT = 2000;
export const RETAIN_NOTIFICATIONS = 200;
export const RETAIN_CASH = 3000;
export const RETAIN_HISTORY = 40;
export const RETAIN_SYNCED_OPS = 100;

export function idsToPrune(rows: Array<{ id: string; createdAt: string }>, keep = LOCAL_BACKUP_KEEP): string[] {
  const sorted = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return sorted.slice(0, Math.max(0, sorted.length - keep)).map((row) => row.id);
}

export function capList<T>(items: T[] | undefined, keep: number): T[] {
  const list = items || [];
  return list.length > keep ? list.slice(0, keep) : list;
}

export function capHistories(
  histories: Record<string, unknown[]> | undefined,
  keep = RETAIN_HISTORY
): Record<string, unknown[]> {
  const source = histories || {};
  const next: Record<string, unknown[]> = {};
  for (const key of Object.keys(source)) {
    const rows = source[key] || [];
    next[key] = rows.length > keep ? rows.slice(0, keep) : rows;
  }
  return next;
}

export function capOpsSlice<T extends Record<string, unknown>>(slice: T): T {
  const next: Record<string, unknown> = { ...slice };
  if (Array.isArray(next.auditEvents)) next.auditEvents = capList(next.auditEvents, RETAIN_AUDIT);
  if (Array.isArray(next.notifications)) next.notifications = capList(next.notifications, RETAIN_NOTIFICATIONS);
  if (Array.isArray(next.cashMovements)) next.cashMovements = capList(next.cashMovements, RETAIN_CASH);
  if (next.deviceHistories && typeof next.deviceHistories === 'object') {
    next.deviceHistories = capHistories(next.deviceHistories as Record<string, unknown[]>);
  }
  return next as T;
}

export function transferableDeviceError(
  device: { status: string; currentLocationId: string } | undefined,
  fromLocationId: string
): string | null {
  if (!device) return 'Device is not in the registry.';
  if (device.currentLocationId !== fromLocationId) return 'Device is not at the origin hub.';
  if (device.status !== 'AVAILABLE' && device.status !== 'AT_STORE') {
    return `CANNOT TRANSFER: device is currently ${device.status}.`;
  }
  return null;
}

export function saleLocationError(deviceLocationId: string | undefined, saleLocationId: string): string | null {
  if (!deviceLocationId) return 'Device is not in the registry.';
  if (deviceLocationId !== saleLocationId) return 'WRONG BRANCH: transfer the device first.';
  return null;
}

export function syncedIdsToDrop(
  ops: Array<{ operationId: string; syncStatus: string; createdAtClient: string }>,
  keep = RETAIN_SYNCED_OPS
): string[] {
  const synced = ops
    .filter((op) => op.syncStatus === 'SYNCED')
    .sort((a, b) => a.createdAtClient.localeCompare(b.createdAtClient));
  return synced.slice(0, Math.max(0, synced.length - keep)).map((op) => op.operationId);
}
