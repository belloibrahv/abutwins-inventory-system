import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { BranchesService } from './branches.service';
import { ApiTags } from '@nestjs/swagger';
@ApiTags('branches')
@Controller('branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}
  @Get() findAll(@Query('org') org?: string) { return this.branchesService.findAll(org); }
  @Get(':id') findById(@Param('id') id: string) { return this.branchesService.findById(id); }
  @Get(':id/stats') getStats(@Param('id') id: string) { return this.branchesService.getStats(id); }
  @Post() create(@Body() dto: any) { return this.branchesService.create(dto); }
  @Put(':id') update(@Param('id') id: string, @Body() dto: any) { return this.branchesService.update(id, dto); }
}
