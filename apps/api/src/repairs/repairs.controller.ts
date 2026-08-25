import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RepairsService } from './repairs.service';

@ApiTags('Repairs & QC')
@Controller('repairs')
export class RepairsController {
  constructor(private readonly repairsService: RepairsService) {}

  @Get()
  @ApiOperation({ summary: 'List repair tickets' })
  findAll() {
    return this.repairsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create new repair ticket' })
  create(@Body() body: any) {
    return this.repairsService.createTicket(body);
  }

  @Post(':id/qc')
  @ApiOperation({ summary: 'Complete QC inspection and restock refurbished unit' })
  completeQC(@Param('id') id: string, @Body() body: any) {
    return this.repairsService.completeQC(id, {
      ...body,
      actorUserId: body.actorUserId || 'usr-admin-01',
      actorUserName: body.actorUserName || 'Alhaji Abubakar',
    });
  }
}
