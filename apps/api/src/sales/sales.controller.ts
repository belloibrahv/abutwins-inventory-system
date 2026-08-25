import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SalesService } from './sales.service';

@ApiTags('Sales & Allocation')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('orders')
  @ApiOperation({ summary: 'List sales orders' })
  findAll() {
    return this.salesService.findAll();
  }

  @Post('orders')
  @ApiOperation({ summary: 'Create POS sale with concurrency-guarded device allocation' })
  completeSale(@Body() body: any) {
    return this.salesService.completeSale({
      ...body,
      salesStaffUserId: body.salesStaffUserId || 'usr-admin-01',
      salesStaffUserName: body.salesStaffUserName || 'Alhaji Abubakar',
    });
  }
}
