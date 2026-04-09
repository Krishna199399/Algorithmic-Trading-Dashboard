import { Controller, Get, Patch, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PositionsService } from './positions.service';

@Controller('positions')
@UseGuards(JwtAuthGuard)
export class PositionsController {
  constructor(private positionsService: PositionsService) {}

  @Get()
  async findAll(@Request() req, @Query('portfolioId') portfolioId?: string) {
    const positions = await this.positionsService.findAll(req.user.userId, portfolioId);
    return { success: true, data: positions };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const position = await this.positionsService.findOne(id, req.user.userId);
    return { success: true, data: position };
  }

  @Patch(':id/price')
  async updatePrice(@Param('id') id: string, @Body() data: { currentPrice: number }, @Request() req) {
    const position = await this.positionsService.updatePrice(id, req.user.userId, data.currentPrice);
    return { success: true, data: position };
  }

  @Patch(':id/close')
  async close(@Param('id') id: string, @Body() data: { closePrice: number }, @Request() req) {
    const position = await this.positionsService.close(id, req.user.userId, data.closePrice);
    return { success: true, data: position, message: 'Position closed' };
  }
}
