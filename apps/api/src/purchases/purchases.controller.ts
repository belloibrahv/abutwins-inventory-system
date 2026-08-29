import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { ApiTags } from '@nestjs/swagger';
@ApiTags('purchases')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}
  @Get('orders') findAllOrders(@Query('org') org?: string, @Query('status') status?: string) { return this.purchasesService.findAllOrders(org, status); }
  @Post('orders') createOrder(@Body() dto: any) { return this.purchasesService.createOrder(dto); }
  @Put('orders/:id/status') updateStatus(@Param('id') id: string, @Body('status') status: string) { return this.purchasesService.updateOrderStatus(id, status); }
  @Get('receipts') findAllReceipts(@Query('org') org?: string) { return this.purchasesService.findAllReceipts(org); }
}
