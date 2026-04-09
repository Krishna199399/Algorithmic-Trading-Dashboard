import { Controller, Post, Get, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdvancedOrdersService } from './advanced-orders.service';

@Controller('advanced-orders')
@UseGuards(JwtAuthGuard)
export class AdvancedOrdersController {
  constructor(private readonly advancedOrdersService: AdvancedOrdersService) {}

  // Create GTT Order
  @Post('gtt')
  async createGTTOrder(@Request() req, @Body() data: any) {
    return this.advancedOrdersService.createGTTOrder(req.user.userId, data);
  }

  // Create Bracket Order
  @Post('bracket')
  async createBracketOrder(@Request() req, @Body() data: any) {
    return this.advancedOrdersService.createBracketOrder(req.user.userId, data);
  }

  // Create Cover Order
  @Post('cover')
  async createCoverOrder(@Request() req, @Body() data: any) {
    return this.advancedOrdersService.createCoverOrder(req.user.userId, data);
  }

  // Get all advanced orders
  @Get()
  async getUserAdvancedOrders(@Request() req) {
    return this.advancedOrdersService.getUserAdvancedOrders(req.user.userId);
  }

  // Cancel GTT order
  @Delete('gtt/:id')
  async cancelGTTOrder(@Request() req, @Param('id') id: string) {
    return this.advancedOrdersService.cancelGTTOrder(req.user.userId, id);
  }
}
