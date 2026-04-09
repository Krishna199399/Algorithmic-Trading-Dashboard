import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { AdminService } from './admin.service';
import { UpdateUserDto, SendAnnouncementDto } from './dto/update-user.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // Dashboard
  @Get('dashboard/stats')
  async getDashboardStats() {
    const stats = await this.adminService.getDashboardStats();
    return {
      success: true,
      data: stats,
    };
  }

  // User Management
  @Get('users')
  async getAllUsers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
  ) {
    const result = await this.adminService.getAllUsers(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
      status,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Get('users/:id')
  async getUserDetails(@Param('id') id: string) {
    const user = await this.adminService.getUserDetails(id);
    return {
      success: true,
      data: user,
    };
  }

  @Patch('users/:id')
  async updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    const user = await this.adminService.updateUser(id, dto);
    return {
      success: true,
      data: user,
      message: 'User updated successfully',
    };
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.OK)
  async deleteUser(@Param('id') id: string) {
    const result = await this.adminService.deleteUser(id);
    return result;
  }

  // Strategy Management
  @Get('strategies')
  async getAllStrategies(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.adminService.getAllStrategies(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Delete('strategies/:id')
  @HttpCode(HttpStatus.OK)
  async deleteStrategy(@Param('id') id: string) {
    const result = await this.adminService.deleteStrategy(id);
    return result;
  }

  // Backtest Management
  @Get('backtests')
  async getAllBacktests(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
  ) {
    const result = await this.adminService.getAllBacktests(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
      status,
    );
    return {
      success: true,
      data: result,
    };
  }

  // Portfolio Management
  @Get('portfolios')
  async getAllPortfolios(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: string,
  ) {
    const result = await this.adminService.getAllPortfolios(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
      type,
    );
    return {
      success: true,
      data: result,
    };
  }

  // Trade Monitoring
  @Get('trades')
  async getAllTrades(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.adminService.getAllTrades(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 50,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Get('trades/analytics')
  async getTradeAnalytics() {
    const analytics = await this.adminService.getTradeAnalytics();
    return {
      success: true,
      data: analytics,
    };
  }

  // System Monitoring
  @Get('system/health')
  async getSystemHealth() {
    const health = await this.adminService.getSystemHealth();
    return {
      success: true,
      data: health,
    };
  }

  @Get('system/logs')
  async getActivityLogs(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.adminService.getActivityLogs(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 50,
    );
    return {
      success: true,
      data: result,
    };
  }

  // Analytics
  @Get('analytics/user-growth')
  async getUserGrowthData(@Query('days') days?: string) {
    const data = await this.adminService.getUserGrowthData(
      days ? parseInt(days) : 30,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('analytics/trading-volume')
  async getTradingVolumeData(@Query('days') days?: string) {
    const data = await this.adminService.getTradingVolumeData(
      days ? parseInt(days) : 30,
    );
    return {
      success: true,
      data,
    };
  }

  // Notifications
  @Post('notifications/announcement')
  async sendAnnouncement(@Body() dto: SendAnnouncementDto) {
    const result = await this.adminService.sendAnnouncement(dto);
    return result;
  }
}
