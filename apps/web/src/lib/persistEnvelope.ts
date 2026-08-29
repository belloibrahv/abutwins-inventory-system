/** Zustand persist stores `{ state, version }`. Reject garbage so hydrate falls back to seed. */
export function isPersistedOpsEnvelope(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as { state?: unknown; version?: unknown };
    return !!parsed && typeof parsed === 'object' && parsed.state != null;
  } catch {
    return false;
  }
}
