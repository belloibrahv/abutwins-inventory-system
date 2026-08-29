import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { DevicesModule } from './devices/devices.module';
import { TransfersModule } from './transfers/transfers.module';
import { SalesModule } from './sales/sales.module';
import { ReturnsModule } from './returns/returns.module';
import { RepairsModule } from './repairs/repairs.module';
import { SyncModule } from './sync/sync.module';
import { AuditModule } from './audit/audit.module';
import { SwapsModule } from './swaps/swaps.module';
import { ExpensesModule } from './expenses/expenses.module';
import { ReportsModule } from './reports/reports.module';
import { HealthController } from './health/health.controller';
import { CustomersModule } from './customers/customers.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { PurchasesModule } from './purchases/purchases.module';
import { ApprovalsModule } from './approvals/approvals.module';
import { NotificationsModule } from './notifications/notifications.module';
import { BranchesModule } from './branches/branches.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    DevicesModule,
    TransfersModule,
    SalesModule,
    ReturnsModule,
    RepairsModule,
    SyncModule,
    AuditModule,
    SwapsModule,
    ExpensesModule,
    ReportsModule,
    CustomersModule,
    SuppliersModule,
    PurchasesModule,
    ApprovalsModule,
    NotificationsModule,
    BranchesModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}

