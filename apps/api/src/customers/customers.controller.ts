import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  findAll(@Query('org') org?: string, @Query('q') q?: string) {
    return this.customersService.findAll(org, q);
  }

  @Get(':id')
  findById(@Param('id') id: string, @Query('org') org?: string) {
    return this.customersService.findById(id, org);
  }

  @Get(':id/ledger')
  getLedger(@Param('id') id: string, @Query('org') org?: string) {
    return this.customersService.getLedger(id, org);
  }

  @Post()
  create(@Body() dto: { name: string; email?: string; phone: string; address?: string; organizationId?: string }) {
    return this.customersService.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: { name?: string; email?: string; phone?: string; address?: string }) {
    return this.customersService.update(id, dto);
  }
}
