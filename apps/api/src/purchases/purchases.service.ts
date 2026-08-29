import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class PurchasesService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly ORG = 'org-abutwins-01';

  async findAllOrders(organizationId = this.ORG, status?: string) {
    try {
      const where: any = { organizationId };
      if (status && status !== 'ALL') where.status = status;
      return await this.prisma.purchaseOrder.findMany({ where, include: { destinationLocation: true, goodsReceipts: true }, orderBy: { createdAt: 'desc' } });
    } catch { return []; }
  }

  async createOrder(dto: {
    organizationId?: string; supplierId: string; supplierName: string;
    destinationLocationId: string; items: any[]; totalAmount: number;
    notes?: string; createdByUserId: string; createdByUserName: string;
  }) {
    const orgId = dto.organizationId || this.ORG;
    const ref = `PO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    return this.prisma.purchaseOrder.create({
      data: {
        referenceNumber: ref, organizationId: orgId,
        supplierId: dto.supplierId, supplierName: dto.supplierName,
        destinationLocationId: dto.destinationLocationId,
        items: dto.items, totalExpectedUnits: dto.items.length,
        totalAmount: dto.totalAmount, status: 'DRAFT', notes: dto.notes,
      },
    });
  }

  async updateOrderStatus(id: string, status: string) {
    return this.prisma.purchaseOrder.update({ where: { id }, data: { status } });
  }

  async findAllReceipts(organizationId = this.ORG) {
    try {
      return await this.prisma.goodsReceipt.findMany({ where: { organizationId }, include: { purchaseOrder: true, location: true }, orderBy: { createdAt: 'desc' } });
    } catch { return []; }
  }
}
