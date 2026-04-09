import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MarketDataGateway } from '../websocket/websocket.gateway';

export interface CreateNotificationDto {
  userId: string;
  type: 'alert' | 'trade' | 'order' | 'system' | 'info';
  title: string;
  message: string;
  data?: any;
  priority?: 'low' | 'medium' | 'high';
}

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private websocketGateway: MarketDataGateway,
  ) {}

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        data: dto.data || {},
        priority: dto.priority || 'medium',
        isRead: false,
      },
    });

    // Send via WebSocket
    this.websocketGateway.broadcastNotification(dto.userId, notification);

    return notification;
  }

  async findAll(userId: string, filters?: { isRead?: boolean; type?: string }) {
    const where: any = { userId };
    
    if (filters?.isRead !== undefined) {
      where.isRead = filters.isRead;
    }
    
    if (filters?.type) {
      where.type = filters.type;
    }

    return this.prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100, // Limit to last 100 notifications
    });
  }

  async findOne(id: string, userId: string) {
    return this.prisma.notification.findFirst({
      where: { id, userId },
    });
  }

  async markAsRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async delete(id: string, userId: string) {
    return this.prisma.notification.deleteMany({
      where: { id, userId },
    });
  }

  async deleteAll(userId: string) {
    return this.prisma.notification.deleteMany({
      where: { userId },
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  // Notification preferences
  async getPreferences(userId: string) {
    let prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!prefs) {
      // Create default preferences
      prefs = await this.prisma.notificationPreference.create({
        data: {
          userId,
          emailEnabled: true,
          smsEnabled: false,
          pushEnabled: true,
          alertsEnabled: true,
          tradesEnabled: true,
          ordersEnabled: true,
          systemEnabled: true,
        },
      });
    }

    return prefs;
  }

  async updatePreferences(userId: string, data: any) {
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      update: data,
      create: {
        userId,
        ...data,
      },
    });
  }

  // Send notification to user (with preferences check)
  async sendNotification(dto: CreateNotificationDto) {
    const prefs = await this.getPreferences(dto.userId);

    // Check if notification type is enabled
    const typeEnabled = this.isNotificationTypeEnabled(dto.type, prefs);
    
    if (!typeEnabled) {
      return null; // Don't send if disabled
    }

    // Create in-app notification
    const notification = await this.create(dto);

    // Send email if enabled
    if (prefs.emailEnabled) {
      // TODO: Integrate with email service
      console.log(`Email notification to user ${dto.userId}: ${dto.title}`);
    }

    // Send SMS if enabled
    if (prefs.smsEnabled) {
      // TODO: Integrate with SMS service
      console.log(`SMS notification to user ${dto.userId}: ${dto.title}`);
    }

    // Send push if enabled
    if (prefs.pushEnabled) {
      // TODO: Integrate with push notification service
      console.log(`Push notification to user ${dto.userId}: ${dto.title}`);
    }

    return notification;
  }

  private isNotificationTypeEnabled(type: string, prefs: any): boolean {
    switch (type) {
      case 'alert':
        return prefs.alertsEnabled;
      case 'trade':
        return prefs.tradesEnabled;
      case 'order':
        return prefs.ordersEnabled;
      case 'system':
        return prefs.systemEnabled;
      default:
        return true;
    }
  }

  // Bulk operations
  async createBulk(notifications: CreateNotificationDto[]) {
    const created = await Promise.all(
      notifications.map(dto => this.create(dto))
    );
    return created;
  }

  async deleteOldNotifications(daysOld: number = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    return this.prisma.notification.deleteMany({
      where: {
        createdAt: { lt: cutoffDate },
        isRead: true,
      },
    });
  }
}
