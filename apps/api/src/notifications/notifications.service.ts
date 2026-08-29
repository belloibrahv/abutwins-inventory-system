import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly ORG = 'org-abutwins-01';

  async findForUser(userId: string, organizationId = this.ORG, unreadOnly = false) {
    try {
      const where: any = { organizationId, userId };
      if (unreadOnly) where.isRead = false;
      return await this.prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: 50 });
    } catch { return []; }
  }

  async create(dto: { organizationId?: string; userId: string; type: string; title: string; body: string; icon?: string; linkType?: string; linkId?: string }) {
    return this.prisma.notification.create({ data: { ...dto, organizationId: dto.organizationId || this.ORG } });
  }

  async markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { isRead: true, readAt: new Date() } });
  }

  async markAllRead(userId: string, organizationId = this.ORG) {
    return this.prisma.notification.updateMany({ where: { userId, organizationId, isRead: false }, data: { isRead: true, readAt: new Date() } });
  }
}
