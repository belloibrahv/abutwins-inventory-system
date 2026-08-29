export type ConflictResolution = 'ACCEPTED_SERVER' | 'OVERRIDDEN_CLIENT';

export function conflictResolutionPatch(resolution: ConflictResolution): {
  resolutionStatus: ConflictResolution;
  operationStatus: 'FAILED' | 'SYNCED';
  note: string;
} {
  if (resolution === 'ACCEPTED_SERVER') {
    return {
      resolutionStatus: 'ACCEPTED_SERVER',
      operationStatus: 'FAILED',
      note: 'Local offline write discarded; server state retained.',
    };
  }
  return {
    resolutionStatus: 'OVERRIDDEN_CLIENT',
    operationStatus: 'SYNCED',
    note: 'Supervisor override: client payload kept as authoritative.',
  };
}
