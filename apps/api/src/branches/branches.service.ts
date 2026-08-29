import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly ORG = 'org-abutwins-01';

  async findAll(organizationId = this.ORG) {
    try {
      return await this.prisma.location.findMany({
        where: { organizationId },
        include: { inventoryBalances: { include: { product: true } } },
        orderBy: { name: 'asc' },
      });
    } catch { return []; }
  }

  async findById(id: string) {
    const branch = await this.prisma.location.findFirst({ where: { id } });
    if (!branch) throw new NotFoundException(`Branch ${id} not found`);
    return branch;
  }

  async create(dto: { organizationId?: string; name: string; code: string; type?: string; address?: string; city?: string; state?: string }) {
    return this.prisma.location.create({
      data: { ...dto, organizationId: dto.organizationId || this.ORG, type: dto.type || 'STORE' },
    });
  }

  async update(id: string, dto: { name?: string; address?: string; city?: string; state?: string }) {
    return this.prisma.location.update({ where: { id }, data: dto });
  }

  async getStats(id: string) {
    try {
      const [balances, transfers, sales] = await Promise.all([
        this.prisma.inventoryBalance.findMany({ where: { locationId: id }, include: { product: true } }),
        this.prisma.transfer.findMany({ where: { OR: [{ fromLocationId: id }, { toLocationId: id }] }, orderBy: { createdAt: 'desc' }, take: 10 }),
        this.prisma.salesOrder.findMany({ where: { locationId: id }, orderBy: { createdAt: 'desc' }, take: 10 }),
      ]);
      const totalStock = balances.reduce((s, b) => s + b.quantityOnHand, 0);
      const totalRevenue = sales.reduce((s, o) => s + o.totalAmount, 0);
      return { balances, transfers, sales, totalStock, totalRevenue };
    } catch { return { balances: [], transfers: [], sales: [], totalStock: 0, totalRevenue: 0 }; }
  }
}
