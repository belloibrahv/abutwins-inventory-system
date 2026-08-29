import { Module } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { DevicesController } from './devices.controller';
import { ImeiController } from './imei.controller';

@Module({
  controllers: [DevicesController, ImeiController],
  providers: [DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}
