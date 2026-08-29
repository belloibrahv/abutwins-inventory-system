import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class ApprovalsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly ORG = 'org-abutwins-01';

  async findAll(organizationId = this.ORG, status?: string, assignedTo?: string) {
    try {
      const where: any = { organizationId };
      if (status && status !== 'ALL') where.status = status;
      if (assignedTo) where.assignedToUserId = assignedTo;
      return await this.prisma.approvalRequest.findMany({ where, orderBy: { createdAt: 'desc' } });
    } catch { return []; }
  }

  async create(dto: {
    organizationId?: string; type: string; entityType: string; entityId?: string; entityRef?: string;
    subject: string; description: string; metadata?: any; requestedByUserId: string; requestedByUserName: string;
    assignedToUserId?: string; assignedToUserName?: string; priority?: string; expiresAt?: Date;
  }) {
    const orgId = dto.organizationId || this.ORG;
    const ref = `APR-${Date.now()}`;
    return this.prisma.approvalRequest.create({
      data: { referenceNumber: ref, organizationId: orgId, ...dto, status: 'PENDING' },
    });
  }

  async respond(id: string, dto: { status: 'APPROVED' | 'REJECTED'; responseNotes?: string; respondedByUserId: string }) {
    return this.prisma.approvalRequest.update({
      where: { id },
      data: { status: dto.status, responseNotes: dto.responseNotes, respondedAt: new Date() },
    });
  }
}
