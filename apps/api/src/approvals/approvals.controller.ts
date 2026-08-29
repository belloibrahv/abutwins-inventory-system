import { Controller, Get, Post, Put, Param, Body, Query } from '@nestjs/common';
import { ApprovalsService } from './approvals.service';
import { ApiTags } from '@nestjs/swagger';
@ApiTags('approvals')
@Controller('approvals')
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}
  @Get() findAll(@Query('org') org?: string, @Query('status') status?: string, @Query('assignedTo') assignedTo?: string) { return this.approvalsService.findAll(org, status, assignedTo); }
  @Post() create(@Body() dto: any) { return this.approvalsService.create(dto); }
  @Put(':id/respond') respond(@Param('id') id: string, @Body() dto: any) { return this.approvalsService.respond(id, dto); }
}
