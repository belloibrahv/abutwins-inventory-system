import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { isValidLuhn, normalizeImei } from '@abutwins/validation';
import type { DeviceCondition } from '@abutwins/types';
import { mockDevices } from '../prisma/mock-db';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01', query?: string, status?: string) {
    try {
      const where: any = { organizationId };

      if (status && status !== 'ALL') {
        where.status = status;
      }

      if (query) {
        const q = query.trim();
        where.OR = [
          { imei1: { contains: q, mode: 'insensitive' } },
          { imei2: { contains: q, mode: 'insensitive' } },
          { serialNumber: { contains: q, mode: 'insensitive' } },
          { product: { name: { contains: q, mode: 'insensitive' } } },
        ];
      }

      return await this.prisma.device.findMany({
        where,
        include: {
          product: true,
          currentLocation: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      const q = (query || '').toLowerCase();
      return mockDevices.filter((d: { status?: string; imei1?: string; imei2?: string; serialNumber?: string; productName?: string }) => {
        if (status && status !== 'ALL' && d.status !== status) return false;
        if (!q) return true;
        return (
          (d.imei1 || '').toLowerCase().includes(q) ||
          (d.imei2 || '').toLowerCase().includes(q) ||
          (d.serialNumber || '').toLowerCase().includes(q) ||
          (d.productName || '').toLowerCase().includes(q)
        );
      });
    }
  }

  async findByImei(imei: string, organizationId: string = 'org-abutwins-01') {
    const clean = normalizeImei(imei);
    try {
      const device = await this.prisma.device.findFirst({
        where: {
          organizationId,
          OR: [{ imei1: clean }, { imei2: clean }],
        },
        include: {
          product: true,
          currentLocation: true,
          history: { orderBy: { timestamp: 'desc' } },
        },
      });

      if (!device) {
        throw new NotFoundException(`Device with IMEI ${clean} was not found in the registry.`);
      }

      return device;
    } catch (err: unknown) {
      if (err instanceof NotFoundException) throw err;
      const fallback = mockDevices.find(
        (d: { imei1?: string; imei2?: string }) => d.imei1 === clean || d.imei2 === clean
      );
      if (fallback) return fallback;
      throw new NotFoundException(`Device with IMEI ${clean} was not found.`);
    }
  }

  async registerDevice(dto: {
    organizationId?: string;
    productId: string;
    imei1: string;
    imei2?: string;
    serialNumber?: string;
    barcode?: string;
    condition: DeviceCondition;
    locationId: string;
    costPrice?: number;
    sellingPrice?: number;
    actorUserId: string;
    actorUserName: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const cleanImei1 = normalizeImei(dto.imei1);
    const cleanImei2 = dto.imei2 ? normalizeImei(dto.imei2) : undefined;

    if (!isValidLuhn(cleanImei1)) {
      throw new BadRequestException('IMEI 1 failed Luhn checksum algorithm or has invalid length.');
    }

    if (cleanImei2 && !isValidLuhn(cleanImei2)) {
      throw new BadRequestException('IMEI 2 failed Luhn checksum algorithm or has invalid length.');
    }

    try {
      // Database transaction: Check uniqueness + Create Device + Create Initial History + Update Inventory Balance
      return await this.prisma.$transaction(async (tx) => {
        // 1. Check duplicate
        const existing = await tx.device.findFirst({
          where: {
            organizationId: orgId,
            OR: [{ imei1: cleanImei1 }, { imei2: cleanImei1 }],
          },
          include: { currentLocation: true },
        });

        if (existing) {
          throw new ConflictException({
            code: 'IMEI_ALREADY_EXISTS',
            message: `DUPLICATE REJECTED: IMEI ${cleanImei1} already exists at ${existing.currentLocation.name} (Status: ${existing.status}).`,
          });
        }

        // 2. Create Device
        const device = await tx.device.create({
          data: {
            organizationId: orgId,
            productId: dto.productId,
            imei1: cleanImei1,
            imei2: cleanImei2,
            serialNumber:
              dto.serialNumber || `AT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
            barcode: dto.barcode,
            status: 'AVAILABLE',
            condition: dto.condition || 'NEW',
            currentLocationId: dto.locationId,
            ownershipType: 'OWNED',
            costPrice: dto.costPrice || 0,
            sellingPrice: dto.sellingPrice || 0,
          },
          include: { product: true, currentLocation: true },
        });

        // 3. Create Immutable History Record
        await tx.deviceHistory.create({
          data: {
            deviceId: device.id,
            eventType: 'RECEIVED',
            toStatus: 'AVAILABLE',
            toLocationId: dto.locationId,
            referenceType: 'RECEIPT',
            referenceCode: `GRN-${Date.now()}`,
            actorUserId: dto.actorUserId,
            actorUserName: dto.actorUserName,
            notes: 'Physical intake confirmed with Luhn validation.',
          },
        });

        // 4. Update Materialized Inventory Balance
        await tx.inventoryBalance.upsert({
          where: {
            organizationId_productId_locationId: {
              organizationId: orgId,
              productId: dto.productId,
              locationId: dto.locationId,
            },
          },
          update: {
            quantityOnHand: { increment: 1 },
            quantityAvailable: { increment: 1 },
          },
          create: {
            organizationId: orgId,
            productId: dto.productId,
            locationId: dto.locationId,
            quantityOnHand: 1,
            quantityAvailable: 1,
          },
        });

        return device;
      });
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof ConflictException) {
        throw err;
      }
      throw new BadRequestException((err as Error).message);
    }
  }

  async getHistory(deviceId: string) {
    try {
      return await this.prisma.deviceHistory.findMany({
        where: { deviceId },
        orderBy: { timestamp: 'desc' },
      });
    } catch {
      return [];
    }
  }
}
