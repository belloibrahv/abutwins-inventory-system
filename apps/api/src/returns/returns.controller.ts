import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReturnsService } from './returns.service';

@ApiTags('Returns & RMA')
@Controller('returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Get()
  @ApiOperation({ summary: 'List customer returns and RMA records' })
  findAll() {
    return this.returnsService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Process customer return with IMEI fraud mismatch defense' })
  processReturn(@Body() body: any) {
    return this.returnsService.processReturn({
      ...body,
      actorUserId: body.actorUserId || 'usr-admin-01',
      actorUserName: body.actorUserName || 'Alhaji Abubakar',
    });
  }
}
