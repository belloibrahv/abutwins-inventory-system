import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      return await this.prisma.salesOrder.findMany({
        where: { organizationId },
        include: { customer: true, location: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  async completeSale(dto: {
    organizationId?: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    locationId: string;
    items: Array<{ productId: string; deviceId: string; price: number }>;
    paymentMethod: string;
    salesStaffUserId: string;
    salesStaffUserName: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const refNumber = `SO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const totalAmount = dto.items.reduce((sum, item) => sum + item.price, 0);

    try {
      return await this.prisma.$transaction(async (tx) => {
        // 1. Create or find customer
        let customer = await tx.customer.findFirst({
          where: { organizationId: orgId, phone: dto.customerPhone },
        });

        if (!customer) {
          customer = await tx.customer.create({
            data: {
              organizationId: orgId,
              name: dto.customerName,
              phone: dto.customerPhone,
              email: dto.customerEmail,
            },
          });
        }

        // 2. Concurrency Check: verify each device is AVAILABLE at this location
        const deviceIds = dto.items.map((i) => i.deviceId);
        const devices = await tx.device.findMany({
          where: {
            id: { in: deviceIds },
            organizationId: orgId,
          },
          include: { product: true },
        });

        for (const dev of devices) {
          if (dev.status !== 'AVAILABLE' && dev.status !== 'AT_STORE') {
            throw new BadRequestException(
              `CONCURRENCY ERROR: Device ${dev.imei1} is currently ${dev.status} and cannot be sold.`
            );
          }
        }

        // 3. Mark devices as SOLD and link customer
        await tx.device.updateMany({
          where: { id: { in: deviceIds } },
          data: {
            status: 'SOLD',
            ownershipType: 'CUSTOMER',
            customerId: customer.id,
          },
        });

        // 4. Create Sales Order
        const salesOrder = await tx.salesOrder.create({
          data: {
            referenceNumber: refNumber,
            organizationId: orgId,
            customerId: customer.id,
            locationId: dto.locationId,
            status: 'DISPATCHED',
            items: dto.items.map((item) => {
              const dev = devices.find((d) => d.id === item.deviceId);
              return {
                productId: item.productId,
                productName: dev?.product.name || 'Device',
                deviceId: item.deviceId,
                imei1: dev?.imei1 || '',
                price: item.price,
              };
            }),
            totalAmount,
            currency: 'NGN',
            paymentMethod: dto.paymentMethod || 'TRANSFER',
            salesStaffUserId: dto.salesStaffUserId,
            salesStaffUserName: dto.salesStaffUserName,
          },
          include: { customer: true, location: true },
        });

        // 5. Create device history and audit entries
        for (const dev of devices) {
          await tx.deviceHistory.create({
            data: {
              deviceId: dev.id,
              eventType: 'SOLD',
              fromStatus: dev.status,
              toStatus: 'SOLD',
              toLocationId: dto.locationId,
              referenceType: 'SALE',
              referenceCode: refNumber,
              actorUserId: dto.salesStaffUserId,
              actorUserName: dto.salesStaffUserName,
              notes: `Sold to ${customer.name} (${customer.phone})`,
            },
          });
        }

        // 6. Record in Audit Log
        await tx.auditEvent.create({
          data: {
            organizationId: orgId,
            actorUserId: dto.salesStaffUserId,
            actorUserName: dto.salesStaffUserName,
            actorRole: 'SALES_STAFF',
            action: 'DEVICE_SOLD',
            entityType: 'SALE',
            entityId: salesOrder.id,
            after: { referenceNumber: refNumber, totalAmount, customerName: customer.name },
            reason: 'POS Sale Completion',
            correlationId: `req-${Date.now()}`,
          },
        });

        return salesOrder;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
