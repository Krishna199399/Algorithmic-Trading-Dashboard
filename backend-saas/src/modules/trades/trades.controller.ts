import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TradesService } from './trades.service';

@Controller('trades')
@UseGuards(JwtAuthGuard)
export class TradesController {
  constructor(private tradesService: TradesService) {}

  @Get()
  async findAll(
    @Request() req,
    @Query('portfolioId') portfolioId?: string,
    @Query('strategyId') strategyId?: string,
    @Query('symbol') symbol?: string,
  ) {
    const trades = await this.tradesService.findAll(req.user.userId, {
      portfolioId,
      strategyId,
      symbol,
    });
    return { success: true, data: trades };
  }

  @Get('statistics')
  async getStatistics(@Request() req, @Query('portfolioId') portfolioId?: string) {
    const stats = await this.tradesService.getStatistics(req.user.userId, portfolioId);
    return { success: true, data: stats };
  }

  @Get('by-symbol')
  async getTradesBySymbol(@Request() req, @Query('portfolioId') portfolioId?: string) {
    const data = await this.tradesService.getTradesBySymbol(req.user.userId, portfolioId);
    return { success: true, data };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const trade = await this.tradesService.findOne(id, req.user.userId);
    return { success: true, data: trade };
  }
}
