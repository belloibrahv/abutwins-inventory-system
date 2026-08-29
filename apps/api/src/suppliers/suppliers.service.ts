import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly ORG = 'org-abutwins-01';

  async findAll(organizationId = this.ORG, q?: string) {
    try {
      const where: any = { organizationId };
      if (q) where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }];
      return await this.prisma.supplier.findMany({ where, orderBy: { createdAt: 'desc' } });
    } catch { return []; }
  }

  async findById(id: string, organizationId = this.ORG) {
    const s = await this.prisma.supplier.findFirst({ where: { id, organizationId } });
    if (!s) throw new NotFoundException(`Supplier ${id} not found`);
    return s;
  }

  async create(dto: { organizationId?: string; name: string; contactPerson?: string; email?: string; phone?: string; address?: string }) {
    return this.prisma.supplier.create({ data: { ...dto, organizationId: dto.organizationId || this.ORG } });
  }

  async update(id: string, dto: { name?: string; contactPerson?: string; email?: string; phone?: string; address?: string }) {
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }
}
