import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      return await this.prisma.auditEvent.findMany({
        where: { organizationId },
        orderBy: { timestamp: 'desc' },
        take: 100,
      });
    } catch {
      return [];
    }
  }

  async logEvent(dto: {
    organizationId?: string;
    actorUserId: string;
    actorUserName: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    before?: any;
    after?: any;
    reason?: string;
    ip?: string;
    userAgent?: string;
    correlationId?: string;
  }) {
    try {
      return await this.prisma.auditEvent.create({
        data: {
          organizationId: dto.organizationId || 'org-abutwins-01',
          actorUserId: dto.actorUserId,
          actorUserName: dto.actorUserName,
          actorRole: dto.actorRole,
          action: dto.action,
          entityType: dto.entityType,
          entityId: dto.entityId,
          before: dto.before,
          after: dto.after,
          reason: dto.reason,
          ip: dto.ip,
          userAgent: dto.userAgent,
          correlationId: dto.correlationId || `req-${Date.now()}`,
        },
      });
    } catch (err: any) {
      console.error('Failed to write audit event:', err.message);
      return null;
    }
  }
}
