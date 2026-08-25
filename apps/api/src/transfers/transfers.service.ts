import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransfersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      return await this.prisma.transfer.findMany({
        where: { organizationId },
        include: { fromLocation: true, toLocation: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  async createTransfer(dto: {
    organizationId?: string;
    fromLocationId: string;
    toLocationId: string;
    deviceIds: string[];
    notes?: string;
    actorUserId: string;
    actorUserName: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';

    if (dto.fromLocationId === dto.toLocationId) {
      throw new BadRequestException('Origin and destination locations cannot be identical.');
    }

    const refNumber = `TRF-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Fetch devices and verify they are AVAILABLE at origin
        const devices = await tx.device.findMany({
          where: {
            id: { in: dto.deviceIds },
            organizationId: orgId,
          },
          include: { product: true },
        });

        if (devices.length !== dto.deviceIds.length) {
          throw new BadRequestException('One or more selected devices could not be found.');
        }

        for (const dev of devices) {
          if (dev.currentLocationId !== dto.fromLocationId) {
            throw new BadRequestException(
              `Device ${dev.imei1} is not located at the origin warehouse.`
            );
          }
          if (dev.status !== 'AVAILABLE' && dev.status !== 'AT_STORE') {
            throw new BadRequestException(
              `Device ${dev.imei1} cannot be transferred because its status is ${dev.status}.`
            );
          }
        }

        // Update status of all devices to IN_TRANSIT
        await tx.device.updateMany({
          where: { id: { in: dto.deviceIds } },
          data: { status: 'IN_TRANSIT' },
        });

        // Record history for each device
        for (const dev of devices) {
          await tx.deviceHistory.create({
            data: {
              deviceId: dev.id,
              eventType: 'TRANSFERRED',
              fromStatus: dev.status,
              toStatus: 'IN_TRANSIT',
              fromLocationId: dto.fromLocationId,
              toLocationId: dto.toLocationId,
              referenceType: 'TRANSFER',
              referenceCode: refNumber,
              actorUserId: dto.actorUserId,
              actorUserName: dto.actorUserName,
              notes: dto.notes || 'Inter-location transfer dispatch',
            },
          });
        }

        // Create Transfer record
        const transfer = await tx.transfer.create({
          data: {
            referenceNumber: refNumber,
            organizationId: orgId,
            fromLocationId: dto.fromLocationId,
            toLocationId: dto.toLocationId,
            status: 'IN_TRANSIT',
            deviceIds: dto.deviceIds,
            deviceDetails: devices.map((d) => ({
              deviceId: d.id,
              imei1: d.imei1,
              productName: d.product.name,
              isReceived: false,
            })),
            totalExpectedUnits: devices.length,
            totalReceivedUnits: 0,
            dispatchedByUserId: dto.actorUserId,
            dispatchedAt: new Date(),
          },
          include: { fromLocation: true, toLocation: true },
        });

        return transfer;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }

  async receiveTransfer(
    transferId: string,
    dto: { scannedImeis: string[]; actorUserId: string; actorUserName: string }
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const transfer = await tx.transfer.findUnique({
          where: { id: transferId },
          include: { toLocation: true },
        });

        if (!transfer) {
          throw new NotFoundException('Transfer dispatch not found.');
        }

        const expectedUnits = transfer.totalExpectedUnits;
        const receivedCount = dto.scannedImeis.length;
        const hasDiscrepancy = receivedCount !== expectedUnits;

        // Update scanned devices to AVAILABLE at destination location
        await tx.device.updateMany({
          where: {
            imei1: { in: dto.scannedImeis },
            id: { in: transfer.deviceIds },
          },
          data: {
            status: 'AVAILABLE',
            currentLocationId: transfer.toLocationId,
          },
        });

        const updatedTransfer = await tx.transfer.update({
          where: { id: transferId },
          data: {
            status: hasDiscrepancy ? 'DISCREPANCY' : 'RECEIVED',
            totalReceivedUnits: receivedCount,
            hasDiscrepancy,
            discrepancyNotes: hasDiscrepancy
              ? `Discrepancy: Received ${receivedCount} of ${expectedUnits} expected units.`
              : null,
            receivedByUserId: dto.actorUserId,
            receivedAt: new Date(),
          },
        });

        return updatedTransfer;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
