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
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async findAll(
    @Request() req,
    @Query('isRead') isRead?: string,
    @Query('type') type?: string,
  ) {
    const filters: any = {};
    
    if (isRead !== undefined) {
      filters.isRead = isRead === 'true';
    }
    
    if (type) {
      filters.type = type;
    }

    const notifications = await this.notificationsService.findAll(
      req.user.userId,
      filters,
    );
    
    return { success: true, data: notifications };
  }

  @Get('unread-count')
  async getUnreadCount(@Request() req) {
    const count = await this.notificationsService.getUnreadCount(req.user.userId);
    return { success: true, data: { count } };
  }

  @Get('preferences')
  async getPreferences(@Request() req) {
    const prefs = await this.notificationsService.getPreferences(req.user.userId);
    return { success: true, data: prefs };
  }

  @Patch('preferences')
  async updatePreferences(@Request() req, @Body() data: any) {
    const prefs = await this.notificationsService.updatePreferences(
      req.user.userId,
      data,
    );
    return {
      success: true,
      data: prefs,
      message: 'Preferences updated successfully',
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const notification = await this.notificationsService.findOne(
      id,
      req.user.userId,
    );
    return { success: true, data: notification };
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @Request() req) {
    await this.notificationsService.markAsRead(id, req.user.userId);
    return { success: true, message: 'Notification marked as read' };
  }

  @Patch('mark-all-read')
  async markAllAsRead(@Request() req) {
    await this.notificationsService.markAllAsRead(req.user.userId);
    return { success: true, message: 'All notifications marked as read' };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.notificationsService.delete(id, req.user.userId);
    return { success: true, message: 'Notification deleted' };
  }

  @Delete()
  async deleteAll(@Request() req) {
    await this.notificationsService.deleteAll(req.user.userId);
    return { success: true, message: 'All notifications deleted' };
  }
}
