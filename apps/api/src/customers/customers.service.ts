import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly ORG = 'org-abutwins-01';

  async findAll(organizationId = this.ORG, query?: string) {
    try {
      const where: any = { organizationId };
      if (query) {
        const q = query.trim();
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q } },
          { email: { contains: q, mode: 'insensitive' } },
        ];
      }
      return await this.prisma.customer.findMany({
        where,
        include: { salesOrders: { orderBy: { createdAt: 'desc' }, take: 5 } },
        orderBy: { createdAt: 'desc' },
      });
    } catch { return []; }
  }

  async findById(id: string, organizationId = this.ORG) {
    try {
      const customer = await this.prisma.customer.findFirst({
        where: { id, organizationId },
        include: {
          salesOrders: { orderBy: { createdAt: 'desc' } },
        },
      });
      if (!customer) throw new NotFoundException(`Customer ${id} not found`);
      return customer;
    } catch (err: any) {
      if (err instanceof NotFoundException) throw err;
      throw new NotFoundException(`Customer ${id} not found`);
    }
  }

  async create(dto: {
    organizationId?: string;
    name: string;
    email?: string;
    phone: string;
    address?: string;
    creditLimit?: number;
  }) {
    const orgId = dto.organizationId || this.ORG;
    return this.prisma.customer.create({
      data: {
        organizationId: orgId,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
      },
    });
  }

  async update(id: string, dto: { name?: string; email?: string; phone?: string; address?: string }) {
    return this.prisma.customer.update({
      where: { id },
      data: dto,
    });
  }

  async getLedger(customerId: string, organizationId = this.ORG) {
    try {
      const [orders, payments] = await Promise.all([
        this.prisma.salesOrder.findMany({
          where: { customerId, organizationId },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.payment.findMany({
          where: { entityId: customerId, organizationId, entityType: 'CUSTOMER' },
          orderBy: { paymentDate: 'desc' },
        }),
      ]);
      const totalSales = orders.reduce((s, o) => s + o.totalAmount, 0);
      const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
      return { orders, payments, totalSales, totalPaid, outstanding: totalSales - totalPaid };
    } catch { return { orders: [], payments: [], totalSales: 0, totalPaid: 0, outstanding: 0 }; }
  }
}
