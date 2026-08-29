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

export function idsToPrune(rows: Array<{ id: string; createdAt: string }>, keep = LOCAL_BACKUP_KEEP): string[] {
  const sorted = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return sorted.slice(0, Math.max(0, sorted.length - keep)).map((row) => row.id);
}
