import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      return await this.prisma.returnRecord.findMany({
        where: { organizationId },
        include: { salesOrder: true, device: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  async processReturn(dto: {
    organizationId?: string;
    salesOrderId: string;
    deviceId: string;
    scannedImei: string;
    reason: string;
    condition: string;
    disposition?: string;
    overrideReason?: string;
    actorUserId: string;
    actorUserName: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const rmaRef = `RMA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Fetch original sales order
        const sale = await tx.salesOrder.findUnique({
          where: { id: dto.salesOrderId },
          include: { customer: true },
        });

        if (!sale) {
          throw new NotFoundException('Original sales order not found.');
        }

        const saleItems = sale.items as any[];
        const targetItem = saleItems.find((i) => i.deviceId === dto.deviceId) || saleItems[0];
        const expectedImei = targetItem?.imei1 || '';

        const isImeiMismatch = dto.scannedImei.trim() !== expectedImei;

        if (isImeiMismatch && !dto.overrideReason) {
          throw new BadRequestException({
            code: 'RETURN_DEVICE_MISMATCH',
            message: `FRAUD LOCK: Scanned IMEI ${dto.scannedImei} does not match original sale IMEI ${expectedImei}. An audited supervisor override reason is required.`,
          });
        }

        // Create return record
        const returnRecord = await tx.returnRecord.create({
          data: {
            referenceNumber: rmaRef,
            organizationId: orgId,
            salesOrderId: sale.id,
            salesOrderRef: sale.referenceNumber,
            customerId: sale.customerId,
            customerName: sale.customer.name,
            expectedImei,
            scannedImei: dto.scannedImei,
            isImeiMismatch,
            deviceId: dto.deviceId,
            productId: targetItem?.productId || 'prod-ip14',
            status: isImeiMismatch && !dto.overrideReason ? 'REQUESTED' : 'INSPECTING',
            reason: dto.reason,
            inspectionCondition: dto.condition,
            disposition: dto.disposition || 'REPAIR',
            overrideReason: dto.overrideReason,
            overrideByUserId: dto.overrideReason ? dto.actorUserId : null,
            createdByUserId: dto.actorUserId,
          },
          include: { salesOrder: true, device: true },
        });

        // Update device status to INSPECTION
        await tx.device.update({
          where: { id: dto.deviceId },
          data: {
            status: 'INSPECTION',
            condition: dto.condition,
          },
        });

        // Create Device History
        await tx.deviceHistory.create({
          data: {
            deviceId: dto.deviceId,
            eventType: 'RETURNED',
            fromStatus: 'SOLD',
            toStatus: 'INSPECTION',
            referenceType: 'RETURN',
            referenceCode: rmaRef,
            actorUserId: dto.actorUserId,
            actorUserName: dto.actorUserName,
            notes: `RMA Return logged. Reason: ${dto.reason}`,
          },
        });

        // If supervisor override, create high-assurance audit event
        if (dto.overrideReason) {
          await tx.auditEvent.create({
            data: {
              organizationId: orgId,
              actorUserId: dto.actorUserId,
              actorUserName: dto.actorUserName,
              actorRole: 'SUPER_ADMIN',
              action: 'RETURN_MISMATCH_OVERRIDDEN',
              entityType: 'RETURN',
              entityId: returnRecord.id,
              after: { expectedImei, scannedImei: dto.scannedImei, rmaRef },
              reason: dto.overrideReason,
              correlationId: `req-${Date.now()}`,
            },
          });
        }

        return returnRecord;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
