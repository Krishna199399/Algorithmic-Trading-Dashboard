import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LiveTradingService } from './live-trading.service';

@Controller('live-trading')
@UseGuards(JwtAuthGuard)
export class LiveTradingController {
  constructor(private readonly liveTradingService: LiveTradingService) { }

  // ─── ORDER MANAGEMENT ─────────────────────────────────────────────────────

  @Post('order')
  async placeOrder(@Request() req, @Body() body: any) {
    const result = await this.liveTradingService.placeOrder(req.user.userId, body);
    return result;
  }

  @Get('orders')
  async getOrderBook(@Request() req) {
    const orders = await this.liveTradingService.getOrderBook(req.user.userId);
    return { success: true, data: orders };
  }

  @Get('active-orders')
  async getActiveOrders(@Request() req, @Query('portfolioId') portfolioId?: string) {
    const orders = await this.liveTradingService.getActiveOrders(req.user.userId, portfolioId);
    return { success: true, data: orders };
  }

  @Delete('order/:id')
  async cancelOrder(@Request() req, @Param('id') orderId: string) {
    return this.liveTradingService.cancelSimOrder(req.user.userId, orderId);
  }

  // ─── POSITIONS ─────────────────────────────────────────────────────────────

  @Get('positions')
  async getLivePositions(@Request() req) {
    const positions = await this.liveTradingService.getLivePositions(req.user.userId);
    return { success: true, data: positions };
  }

  @Post('position/:id/close')
  async closePosition(@Request() req, @Param('id') positionId: string) {
    const result = await this.liveTradingService.closePosition(req.user.userId, positionId);
    return { success: true, data: result, message: 'Position closed' };
  }

  // ─── MARGIN CALCULATOR ─────────────────────────────────────────────────────

  @Get('margin')
  async getMargin(
    @Request() req,
    @Query('symbol') symbol: string,
    @Query('qty') qty: string,
    @Query('side') side: string,
    @Query('product') product: string,
  ) {
    const result = await this.liveTradingService.getMarginRequired(
      req.user.userId,
      symbol,
      Number(qty) || 1,
      side || 'buy',
      product || 'MIS',
    );
    return { success: true, data: result };
  }

  // ─── WATCHLIST ─────────────────────────────────────────────────────────────

  @Get('watchlist')
  async getWatchlist(@Request() req) {
    const watchlist = await this.liveTradingService.getWatchlist(req.user.userId);
    return { success: true, data: watchlist };
  }

  // ─── RISK & SIZE ───────────────────────────────────────────────────────────

  @Get('risk-metrics')
  async getRiskMetrics(@Request() req, @Query('portfolioId') portfolioId: string) {
    const metrics = await this.liveTradingService.getRiskMetrics(req.user.userId, portfolioId);
    return { success: true, data: metrics };
  }

  @Post('calculate-position-size')
  async calculatePositionSize(@Body() body: any) {
    const result = this.liveTradingService.calculatePositionSize(body);
    return { success: true, data: result };
  }

  // ─── LEGACY (paper trading quick order) ───────────────────────────────────

  @Post('quick-order')
  async placeQuickOrder(@Request() req, @Body() body: any) {
    return this.liveTradingService.placeQuickOrder(req.user.userId, body);
  }
}
