import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';

@ApiTags('Finance & Expenses')
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'List all operational expenses' })
  async getExpenses() {
    return this.expensesService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Record an immutable operational expense voucher' })
  async recordExpense(@Body() dto: any) {
    return this.expensesService.recordExpense(dto);
  }
}
