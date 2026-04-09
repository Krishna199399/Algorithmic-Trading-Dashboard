import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BacktestingService } from './backtesting.service';

@Controller('backtests')
@UseGuards(JwtAuthGuard)
export class BacktestingController {
  constructor(private backtestingService: BacktestingService) {}

  @Get()
  async findAll(@Request() req, @Query('strategyId') strategyId?: string) {
    const backtests = await this.backtestingService.findAll(req.user.userId, strategyId);
    return { success: true, data: backtests };
  }

  @Get('compare')
  async compare(@Request() req, @Query('ids') ids: string) {
    const backtestIds = ids.split(',');
    const comparison = await this.backtestingService.getComparison(req.user.userId, backtestIds);
    return { success: true, data: comparison };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const backtest = await this.backtestingService.findOne(id, req.user.userId);
    return { success: true, data: backtest };
  }

  @Post()
  async create(@Body() data: any, @Request() req) {
    const backtest = await this.backtestingService.create(req.user.userId, data);
    return { success: true, data: backtest, message: 'Backtest started' };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.backtestingService.delete(id, req.user.userId);
    return { success: true, message: 'Backtest deleted' };
  }
}
