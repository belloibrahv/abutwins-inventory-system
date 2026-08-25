import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TransfersService } from './transfers.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/auth.decorators';

@ApiTags('Transfers')
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Get()
  @ApiOperation({ summary: 'List inter-location transfers' })
  findAll() {
    return this.transfersService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Dispatch new inter-location transfer' })
  create(@Body() body: any) {
    return this.transfersService.createTransfer({
      ...body,
      actorUserId: body.actorUserId || 'usr-admin-01',
      actorUserName: body.actorUserName || 'Alhaji Abubakar',
    });
  }

  @Post(':id/receive')
  @ApiOperation({ summary: 'Receive transfer and check arrival discrepancies' })
  receive(@Param('id') id: string, @Body() body: any) {
    return this.transfersService.receiveTransfer(id, {
      scannedImeis: body.scannedImeis,
      actorUserId: body.actorUserId || 'usr-admin-01',
      actorUserName: body.actorUserName || 'Alhaji Abubakar',
    });
  }
}
