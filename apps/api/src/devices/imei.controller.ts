import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DevicesService } from './devices.service';

@ApiTags('IMEI')
@Controller('imei')
export class ImeiController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get('search')
  @ApiOperation({ summary: 'Search serialized devices by IMEI, serial, or model' })
  search(@Query('q') q?: string, @Query('imei') imei?: string) {
    return this.devicesService.findAll('org-abutwins-01', q || imei);
  }
}
