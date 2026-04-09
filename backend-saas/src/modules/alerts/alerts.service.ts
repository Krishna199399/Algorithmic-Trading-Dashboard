import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MarketDataGateway } from '../websocket/websocket.gateway';
import { MarketDataService } from '../market-data/market-data.service';

export interface CreateAlertDto {
  userId: string;
  symbol: string;
  type: 'price_above' | 'price_below' | 'percent_change' | 'volume';
  condition: number;
  message?: string;
  isActive?: boolean;
}

@Injectable()
export class AlertsService {
  private checkInterval: NodeJS.Timeout;

  constructor(
    private prisma: PrismaService,
    private websocketGateway: MarketDataGateway,
    private marketDataService: MarketDataService,
  ) {
    // Start alert checking
    this.startAlertChecking();
  }

  async create(data: CreateAlertDto) {
    const alert = await this.prisma.alert.create({
      data: {
        userId: data.userId,
        symbol: data.symbol,
        type: data.type,
        condition: data.condition,
        message: data.message,
        isActive: data.isActive ?? true,
      },
    });

    return alert;
  }

  async findAll(userId: string) {
    return this.prisma.alert.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    return this.prisma.alert.findFirst({
      where: { id, userId },
    });
  }

  async update(id: string, userId: string, data: Partial<CreateAlertDto>) {
    return this.prisma.alert.updateMany({
      where: { id, userId },
      data,
    });
  }

  async delete(id: string, userId: string) {
    return this.prisma.alert.deleteMany({
      where: { id, userId },
    });
  }

  async toggleActive(id: string, userId: string, isActive: boolean) {
    return this.prisma.alert.updateMany({
      where: { id, userId },
      data: { isActive },
    });
  }

  // Check alerts periodically
  private startAlertChecking() {
    this.checkInterval = setInterval(async () => {
      await this.checkAllAlerts();
    }, 5000); // Check every 5 seconds
  }

  private async checkAllAlerts() {
    const activeAlerts = await this.prisma.alert.findMany({
      where: { isActive: true },
    });

    for (const alert of activeAlerts) {
      try {
        const marketData = await this.marketDataService.getMarketData(alert.symbol);
        const triggered = this.checkAlertCondition(alert, marketData);

        if (triggered) {
          await this.triggerAlert(alert, marketData.price);
        }
      } catch (error) {
        console.error(`Error checking alert ${alert.id}:`, error);
      }
    }
  }

  private checkAlertCondition(alert: any, marketData: any): boolean {
    switch (alert.type) {
      case 'price_above':
        return marketData.price >= alert.condition;
      
      case 'price_below':
        return marketData.price <= alert.condition;
      
      case 'percent_change':
        return Math.abs(marketData.changePercent) >= alert.condition;
      
      case 'volume':
        return marketData.volume >= alert.condition;
      
      default:
        return false;
    }
  }

  private async triggerAlert(alert: any, currentPrice: number) {
    // Update alert as triggered
    await this.prisma.alert.update({
      where: { id: alert.id },
      data: {
        isActive: false,
        lastTriggeredAt: new Date(),
        triggeredCount: { increment: 1 },
      },
    });

    // Create notification
    const notification = {
      id: `alert-${alert.id}`,
      type: 'alert',
      title: `Alert Triggered: ${alert.symbol}`,
      message: alert.message || `${alert.symbol} ${alert.type} condition met at ₹${currentPrice.toFixed(2)}`,
      symbol: alert.symbol,
      price: currentPrice,
      alertType: alert.type,
      condition: alert.condition,
    };

    // Send via WebSocket
    this.websocketGateway.broadcastAlert(alert.userId, notification);

    // Store in database
    await this.prisma.notification.create({
      data: {
        userId: alert.userId,
        type: 'alert',
        title: notification.title,
        message: notification.message,
        data: notification,
      },
    });

    console.log(`Alert triggered: ${alert.id} for user ${alert.userId}`);
  }

  onModuleDestroy() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }
  }
}
