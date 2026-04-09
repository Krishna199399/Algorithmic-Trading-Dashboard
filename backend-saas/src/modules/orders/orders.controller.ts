import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Get()
  async findAll(@Request() req, @Query('portfolioId') portfolioId?: string) {
    const orders = await this.ordersService.findAll(req.user.userId, portfolioId);
    return { success: true, data: orders };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const order = await this.ordersService.findOne(id, req.user.userId);
    return { success: true, data: order };
  }

  @Post()
  async create(@Body() data: any, @Request() req) {
    const order = await this.ordersService.create(req.user.userId, data);
    return { success: true, data: order, message: 'Order created' };
  }

  @Post(':id/execute')
  async execute(@Param('id') id: string, @Body() data: { executionPrice: number }, @Request() req) {
    const trade = await this.ordersService.executePaperOrder(id, data.executionPrice);
    return { success: true, data: trade, message: 'Order executed' };
  }

  @Delete(':id')
  async cancel(@Param('id') id: string, @Request() req) {
    const order = await this.ordersService.cancel(id, req.user.userId);
    return { success: true, data: order, message: 'Order cancelled' };
  }
}
