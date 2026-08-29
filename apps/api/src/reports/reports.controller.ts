import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReportsService } from './reports.service';

@ApiTags('Financial & Operational Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('monthly')
  @ApiOperation({ summary: 'Monthly executive financial and operational summary' })
  getMonthly(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.reportsService.getFinancialSummary('MONTHLY', startDate, endDate);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get consolidated executive financial and operational summary' })
  async getSummary(
    @Query('period') period?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return this.reportsService.getFinancialSummary(period, startDate, endDate);
  }
}
