import { Injectable, Logger } from '@nestjs/common';
import type { OfflineOperation, SyncConflictDetails } from '@abutwins/types';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);
  private processedOperationIds = new Set<string>();

  processBatch(dto: {
    clientDeviceId: string;
    organizationId: string;
    operations: OfflineOperation[];
  }) {
    const results = [];
    const conflicts: any[] = [];

    for (const op of dto.operations) {
      const idempotencyKey = `${dto.organizationId}:${op.operationId}`;

      // 1. Idempotency check: if already processed, return previous success
      if (this.processedOperationIds.has(idempotencyKey)) {
        this.logger.log(`Idempotent retry detected for operation ${op.operationId}. Acknowledging.`);
        results.push({
          operationId: op.operationId,
          status: 'SYNCED',
          message: 'Operation previously synced.',
        });
        continue;
      }

      // 2. Conflict simulation check
      if ((op.payload as any)?.simulateConflict) {
        const conflict: SyncConflictDetails = {
          conflictType: 'DEVICE_ALREADY_SOLD',
          serverState: {
            imei1: (op.payload as any).imei1,
            serverStatus: 'SOLD',
            soldAt: '2026-08-25T14:10:00Z',
          },
          clientPayload: op.payload,
          detectedAt: new Date().toISOString(),
          resolutionStatus: 'PENDING_REVIEW',
        };

        conflicts.push({
          operationId: op.operationId,
          conflict,
        });

        results.push({
          operationId: op.operationId,
          status: 'CONFLICT',
          conflict,
        });
        continue;
      }

      // 3. Normal commit
      this.processedOperationIds.add(idempotencyKey);
      results.push({
        operationId: op.operationId,
        status: 'SYNCED',
        serverProcessedAt: new Date().toISOString(),
      });
    }

    return {
      totalReceived: dto.operations.length,
      syncedCount: results.filter((r) => r.status === 'SYNCED').length,
      conflictCount: conflicts.length,
      results,
      conflicts,
    };
  }
}
