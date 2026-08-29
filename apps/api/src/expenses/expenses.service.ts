import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      // Fetch expenses or return audit log fallback
      const auditRecords = await this.prisma.auditEvent.findMany({
        where: {
          organizationId,
          action: 'EXPENSE_RECORDED',
        },
        orderBy: { timestamp: 'desc' },
      });

      return auditRecords.map((a) => ({
        id: a.entityId,
        ...(a.after as any),
        createdAt: a.timestamp,
      }));
    } catch {
      return [];
    }
  }

  async recordExpense(dto: {
    organizationId?: string;
    locationId: string;
    category: string;
    title: string;
    description?: string;
    amount: number;
    currency?: string;
    paymentMethod: string;
    beneficiaryName: string;
    receiptNumber?: string;
    effectiveDate?: string;
    reasonForBackdating?: string;
    recordedByUserId: string;
    recordedByUserName: string;
    approvedByUserId?: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const voucherNumber = `EXP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const effectiveDate = dto.effectiveDate || new Date().toISOString();

    try {
      // Record immutable audit entry
      const auditEvent = await this.prisma.auditEvent.create({
        data: {
          organizationId: orgId,
          actorUserId: dto.recordedByUserId,
          actorUserName: dto.recordedByUserName,
          actorRole: 'ACCOUNTANT',
          action: 'EXPENSE_RECORDED',
          entityType: 'USER', // General ledger category
          entityId: voucherNumber,
          after: {
            voucherNumber,
            locationId: dto.locationId,
            category: dto.category,
            title: dto.title,
            description: dto.description,
            amount: dto.amount,
            currency: dto.currency || 'NGN',
            paymentMethod: dto.paymentMethod,
            beneficiaryName: dto.beneficiaryName,
            receiptNumber: dto.receiptNumber,
            effectiveDate,
            reasonForBackdating: dto.reasonForBackdating,
            recordedByUserId: dto.recordedByUserId,
            recordedByUserName: dto.recordedByUserName,
            approvedByUserId: dto.approvedByUserId,
            status: 'APPROVED',
          },
          reason: dto.reasonForBackdating || 'General Operating Expense Ledger Entry',
          correlationId: `exp-${Date.now()}`,
        },
      });

      return {
        voucherNumber,
        ...dto,
        effectiveDate,
        createdAt: auditEvent.timestamp,
        status: 'APPROVED',
      };
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
