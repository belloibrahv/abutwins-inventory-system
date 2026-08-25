import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RepairsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      return await this.prisma.repairTicket.findMany({
        where: { organizationId },
        include: { device: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  async createTicket(dto: {
    organizationId?: string;
    deviceId: string;
    imei1: string;
    productName: string;
    reportedProblem: string;
    technicianUserName?: string;
    laborCost?: number;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const ticketRef = `REP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const ticket = await tx.repairTicket.create({
          data: {
            ticketNumber: ticketRef,
            organizationId: orgId,
            deviceId: dto.deviceId,
            imei1: dto.imei1,
            productName: dto.productName,
            status: 'IN_PROGRESS',
            reportedProblem: dto.reportedProblem,
            technicianUserName: dto.technicianUserName || 'Engr. Taiwo',
            laborCost: dto.laborCost || 15000,
            totalCost: dto.laborCost || 15000,
            beforeCondition: 'DEFECTIVE',
          },
        });

        await tx.device.update({
          where: { id: dto.deviceId },
          data: { status: 'REPAIRING' },
        });

        return ticket;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }

  async completeQC(
    ticketId: string,
    dto: { passed: boolean; qcNotes: string; actorUserId: string; actorUserName: string }
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const ticket = await tx.repairTicket.findUnique({
          where: { id: ticketId },
        });

        if (!ticket) {
          throw new NotFoundException('Repair ticket not found.');
        }

        const newStatus = dto.passed ? 'COMPLETED_PASSED' : 'COMPLETED_FAILED';

        const updatedTicket = await tx.repairTicket.update({
          where: { id: ticketId },
          data: {
            status: newStatus,
            qcPassed: dto.passed,
            qcNotes: dto.qcNotes,
            qcCheckedByUserId: dto.actorUserId,
          },
        });

        // If passed, restore device to AVAILABLE (REFURBISHED)
        await tx.device.update({
          where: { id: ticket.deviceId },
          data: {
            status: dto.passed ? 'AVAILABLE' : 'DAMAGED',
            condition: dto.passed ? 'REFURBISHED' : 'DEFECTIVE',
          },
        });

        // Record history
        await tx.deviceHistory.create({
          data: {
            deviceId: ticket.deviceId,
            eventType: dto.passed ? 'REPAIRED_QC_PASSED' : 'REPAIRED_QC_FAILED',
            fromStatus: 'REPAIRING',
            toStatus: dto.passed ? 'AVAILABLE' : 'DAMAGED',
            referenceType: 'REPAIR',
            referenceCode: ticket.ticketNumber,
            actorUserId: dto.actorUserId,
            actorUserName: dto.actorUserName,
            notes: `QC Sign-off: ${dto.qcNotes}`,
          },
        });

        return updatedTicket;
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
