import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PaperTradingService } from './paper-trading.service';

@Controller('paper-trading')
@UseGuards(JwtAuthGuard)
export class PaperTradingController {
  constructor(private paperTradingService: PaperTradingService) {}

  @Post('portfolios')
  async createPortfolio(@Request() req, @Body() data: any) {
    const portfolio = await this.paperTradingService.createPortfolio(req.user.userId, data);
    return {
      success: true,
      data: portfolio,
      message: 'Paper portfolio created successfully',
    };
  }

  @Get('portfolios')
  async getPortfolios(@Request() req) {
    const portfolios = await this.paperTradingService.getPortfolios(req.user.userId);
    return {
      success: true,
      data: portfolios,
    };
  }

  @Get('portfolios/:id')
  async getPortfolio(@Request() req, @Param('id') id: string) {
    const portfolio = await this.paperTradingService.getPortfolio(id, req.user.userId);
    return {
      success: true,
      data: portfolio,
    };
  }

  @Post('orders')
  async placeOrder(@Request() req, @Body() data: any) {
    const order = await this.paperTradingService.placeOrder(req.user.userId, data);
    return {
      success: true,
      data: order,
      message: 'Order placed successfully',
    };
  }

  @Delete('orders/:id')
  async cancelOrder(@Request() req, @Param('id') id: string) {
    const result = await this.paperTradingService.cancelOrder(id, req.user.userId);
    return {
      success: true,
      message: 'Order cancelled successfully',
    };
  }

  @Get('portfolios/:id/positions')
  async getPositions(@Request() req, @Param('id') id: string) {
    const positions = await this.paperTradingService.getPositions(id, req.user.userId);
    return {
      success: true,
      data: positions,
    };
  }

  @Get('portfolios/:id/orders')
  async getOrders(@Request() req, @Param('id') id: string) {
    const orders = await this.paperTradingService.getOrders(id, req.user.userId);
    return {
      success: true,
      data: orders,
    };
  }

  @Get('portfolios/:id/trades')
  async getTrades(@Request() req, @Param('id') id: string) {
    const trades = await this.paperTradingService.getTrades(id, req.user.userId);
    return {
      success: true,
      data: trades,
    };
  }

  @Get('portfolios/:id/statistics')
  async getStatistics(@Request() req, @Param('id') id: string) {
    const stats = await this.paperTradingService.getStatistics(id, req.user.userId);
    return {
      success: true,
      data: stats,
    };
  }
}
