import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SwapsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string = 'org-abutwins-01') {
    try {
      // Return sales orders with SWP- reference or swap items
      return await this.prisma.salesOrder.findMany({
        where: {
          organizationId,
          referenceNumber: { startsWith: 'SWP-' },
        },
        include: { customer: true, location: true },
        orderBy: { createdAt: 'desc' },
      });
    } catch {
      return [];
    }
  }

  async processSwapDeal(dto: {
    organizationId?: string;
    customerId?: string;
    customerName: string;
    customerPhone: string;
    locationId: string;
    
    // Incoming Trade-In Phone
    tradeInBrand: string;
    tradeInModel: string;
    tradeInImei1: string;
    tradeInImei2?: string;
    tradeInCondition: string;
    tradeInValuation: number;
    tradeInNotes?: string;
    
    // Outgoing Store Phone
    outgoingDeviceId: string;
    outgoingDevicePrice: number;
    costPrice?: number;
    isPriceOverridden?: boolean;
    managerOverridePasscode?: string;
    
    processingFee?: number;
    amountPaid: number;
    paymentMethod: string;
    handledByUserId: string;
    handledByUserName: string;
    notes?: string;
  }) {
    const orgId = dto.organizationId || 'org-abutwins-01';
    const swapRef = `SWP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const processingFee = dto.processingFee || 0;
    const topUpAmountDue = Math.max(0, dto.outgoingDevicePrice - dto.tradeInValuation + processingFee);
    const balanceDue = Math.max(0, topUpAmountDue - dto.amountPaid);

    // Floor price guard
    if (dto.costPrice && dto.outgoingDevicePrice < dto.costPrice && !dto.isPriceOverridden) {
      throw new BadRequestException(
        `FLOOR PRICE VIOLATION: Selling price (₦${dto.outgoingDevicePrice.toLocaleString()}) cannot be lower than cost price (₦${dto.costPrice.toLocaleString()}) without manager authorization.`
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        // 1. Customer
        let customer = await tx.customer.findFirst({
          where: { organizationId: orgId, phone: dto.customerPhone },
        });

        if (!customer) {
          customer = await tx.customer.create({
            data: {
              organizationId: orgId,
              name: dto.customerName,
              phone: dto.customerPhone,
            },
          });
        }

        // 2. Outgoing device verification
        const outgoingDev = await tx.device.findUnique({
          where: { id: dto.outgoingDeviceId },
          include: { product: true },
        });

        if (!outgoingDev || (outgoingDev.status !== 'AVAILABLE' && outgoingDev.status !== 'AT_STORE')) {
          throw new BadRequestException(
            `Target device ${outgoingDev?.imei1 || dto.outgoingDeviceId} is not available for swap.`
          );
        }

        // 3. Mark outgoing device as SOLD via SWAP
        await tx.device.update({
          where: { id: outgoingDev.id },
          data: {
            status: 'SOLD',
            ownershipType: 'CUSTOMER',
            customerId: customer.id,
            sellingPrice: dto.outgoingDevicePrice,
          },
        });

        await tx.deviceHistory.create({
          data: {
            deviceId: outgoingDev.id,
            eventType: 'SOLD',
            fromStatus: outgoingDev.status,
            toStatus: 'SOLD',
            toLocationId: dto.locationId,
            referenceType: 'SALE',
            referenceCode: swapRef,
            actorUserId: dto.handledByUserId,
            actorUserName: dto.handledByUserName,
            notes: `Dispatched via Swap Deal ${swapRef} to ${customer.name}. Top-up: ₦${dto.amountPaid.toLocaleString()}`,
          },
        });

        // 4. Ingest Trade-In Phone into Device Registry
        // Find or fallback product
        let tradeInProduct = await tx.product.findFirst({
          where: {
            organizationId: orgId,
            name: { contains: dto.tradeInModel, mode: 'insensitive' },
          },
        });

        if (!tradeInProduct) {
          tradeInProduct = await tx.product.findFirst({
            where: { organizationId: orgId },
          });
        }

        let ingestedTradeInId = null;
        if (tradeInProduct) {
          const newTradeIn = await tx.device.create({
            data: {
              organizationId: orgId,
              productId: tradeInProduct.id,
              imei1: dto.tradeInImei1,
              imei2: dto.tradeInImei2,
              status: 'AVAILABLE',
              condition: dto.tradeInCondition || 'USED_GOOD',
              currentLocationId: dto.locationId,
              ownershipType: 'OWNED',
              costPrice: dto.tradeInValuation,
              sellingPrice: dto.tradeInValuation * 1.15, // Suggested initial retail markup
              notes: `Trade-in from Swap Deal ${swapRef} (${dto.tradeInBrand} ${dto.tradeInModel})`,
            },
          });
          ingestedTradeInId = newTradeIn.id;

          await tx.deviceHistory.create({
            data: {
              deviceId: newTradeIn.id,
              eventType: 'RECEIVED',
              toStatus: 'AVAILABLE',
              toLocationId: dto.locationId,
              referenceType: 'RECEIPT',
              referenceCode: swapRef,
              actorUserId: dto.handledByUserId,
              actorUserName: dto.handledByUserName,
              notes: `Intake from customer trade-in (${customer.name}) valued at ₦${dto.tradeInValuation.toLocaleString()}`,
            },
          });
        }

        // 5. Create Sales Order record for the transaction
        const swapOrder = await tx.salesOrder.create({
          data: {
            referenceNumber: swapRef,
            organizationId: orgId,
            customerId: customer.id,
            locationId: dto.locationId,
            status: balanceDue === 0 ? 'PAID' : 'CONFIRMED',
            items: [
              {
                productId: outgoingDev.productId,
                productName: outgoingDev.product.name,
                deviceId: outgoingDev.id,
                imei1: outgoingDev.imei1,
                price: dto.outgoingDevicePrice,
                isSwap: true,
                tradeInImei: dto.tradeInImei1,
                tradeInValuation: dto.tradeInValuation,
                processingFee,
                topUpDue: topUpAmountDue,
                amountPaid: dto.amountPaid,
                balanceDue,
              },
            ],
            totalAmount: dto.outgoingDevicePrice,
            currency: 'NGN',
            paymentMethod: dto.paymentMethod || 'TRANSFER',
            salesStaffUserId: dto.handledByUserId,
            salesStaffUserName: dto.handledByUserName,
          },
          include: { customer: true, location: true },
        });

        // 6. Audit Trail
        await tx.auditEvent.create({
          data: {
            organizationId: orgId,
            actorUserId: dto.handledByUserId,
            actorUserName: dto.handledByUserName,
            actorRole: 'SALES_STAFF',
            action: 'SWAP_DEAL_COMPLETED',
            entityType: 'SALE',
            entityId: swapOrder.id,
            after: {
              swapRef,
              outgoingImei: outgoingDev.imei1,
              tradeInImei: dto.tradeInImei1,
              tradeInValuation: dto.tradeInValuation,
              topUpAmountPaid: dto.amountPaid,
              balanceDue,
            },
            reason: 'Customer Phone Swap Execution',
            correlationId: `swap-${Date.now()}`,
          },
        });

        return {
          swapOrder,
          tradeInDeviceId: ingestedTradeInId,
          referenceNumber: swapRef,
          topUpAmountDue,
          amountPaid: dto.amountPaid,
          balanceDue,
        };
      });
    } catch (err: any) {
      throw new BadRequestException(err.message);
    }
  }
}
