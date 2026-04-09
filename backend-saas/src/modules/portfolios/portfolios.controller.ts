import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PortfoliosService } from './portfolios.service';

@Controller('portfolios')
@UseGuards(JwtAuthGuard)
export class PortfoliosController {
  constructor(private portfoliosService: PortfoliosService) {}

  @Get()
  async findAll(@Request() req) {
    const portfolios = await this.portfoliosService.findAll(req.user.userId);
    return { success: true, data: portfolios };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const portfolio = await this.portfoliosService.findOne(id, req.user.userId);
    return { success: true, data: portfolio };
  }

  @Get(':id/performance')
  async getPerformance(@Param('id') id: string, @Request() req) {
    const performance = await this.portfoliosService.getPerformance(id, req.user.userId);
    return { success: true, data: performance };
  }

  @Post()
  async create(@Body() data: any, @Request() req) {
    const portfolio = await this.portfoliosService.create(req.user.userId, data);
    return { success: true, data: portfolio, message: 'Portfolio created' };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: any, @Request() req) {
    const portfolio = await this.portfoliosService.update(id, req.user.userId, data);
    return { success: true, data: portfolio, message: 'Portfolio updated' };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.portfoliosService.delete(id, req.user.userId);
    return { success: true, message: 'Portfolio deleted' };
  }
}
