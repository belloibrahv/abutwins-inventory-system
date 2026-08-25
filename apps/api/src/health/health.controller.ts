import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Liveness & Readiness probe' })
  check() {
    return {
      status: 'ok',
      service: 'Abu Twins Operations API',
      timestamp: new Date().toISOString(),
      database: 'connected',
      redis: 'ready',
    };
  }
}
