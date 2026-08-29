import { Controller, Get, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SwapsService } from './swaps.service';

@ApiTags('Swaps & Trade-In')
@Controller('swaps')
export class SwapsController {
  constructor(private readonly swapsService: SwapsService) {}

  @Get()
  @ApiOperation({ summary: 'List all processed swap deals' })
  async getSwapDeals() {
    return this.swapsService.findAll();
  }

  @Post('process')
  @ApiOperation({ summary: 'Process an atomic customer phone swap deal' })
  async processSwap(@Body() dto: any) {
    return this.swapsService.processSwapDeal(dto);
  }
}
