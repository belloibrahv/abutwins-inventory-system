import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { ApiTags } from '@nestjs/swagger';
@ApiTags('suppliers')
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}
  @Get() findAll(@Query('org') org?: string, @Query('q') q?: string) { return this.suppliersService.findAll(org, q); }
  @Get(':id') findById(@Param('id') id: string, @Query('org') org?: string) { return this.suppliersService.findById(id, org); }
  @Post() create(@Body() dto: any) { return this.suppliersService.create(dto); }
  @Put(':id') update(@Param('id') id: string, @Body() dto: any) { return this.suppliersService.update(id, dto); }
}
