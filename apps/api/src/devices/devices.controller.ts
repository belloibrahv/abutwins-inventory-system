import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DevicesService } from './devices.service';

@ApiTags('Devices')
@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  @ApiOperation({ summary: 'Retrieve list of tracked serialized devices' })
  findAll(@Query('search') search?: string, @Query('status') status?: string) {
    return this.devicesService.findAll('org-abutwins-01', search, status);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search devices by IMEI, serial, or product name' })
  search(@Query('q') q?: string, @Query('search') search?: string) {
    return this.devicesService.findAll('org-abutwins-01', q || search);
  }

  @Get('by-imei/:imei')
  @ApiOperation({ summary: 'Exact match lookup of device by IMEI 1 or IMEI 2' })
  findByImei(@Param('imei') imei: string) {
    return this.devicesService.findByImei(imei);
  }

  @Post()
  @ApiOperation({ summary: 'Register physical device with IMEI checksum validation' })
  create(@Body() body: any) {
    return this.devicesService.registerDevice(body);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Retrieve immutable historical movement ledger for a device' })
  getHistory(@Param('id') id: string) {
    return this.devicesService.getHistory(id);
  }
}
