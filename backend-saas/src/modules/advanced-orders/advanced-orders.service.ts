import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { BrokerService } from '../broker/broker.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AdvancedOrdersService {
  private readonly logger = new Logger(AdvancedOrdersService.name);

  constructor(
    private prisma: PrismaService,
    private brokerService: BrokerService,
  ) {}

  // GTT (Good Till Triggered) Order
  async createGTTOrder(userId: string, data: {
    symbol: string;
    exchange: string;
    triggerPrice: number;
    orderType: 'MARKET' | 'LIMIT';
    limitPrice?: number;
    quantity: number;
    transactionType: 'BUY' | 'SELL';
    product: 'CNC' | 'MIS' | 'NRML';
    validity?: 'DAY' | 'IOC' | 'GTT';
    expiryDate?: Date;
  }) {
    // Create GTT order in database
    const gttOrder = await this.prisma.gTTOrder.create({
      data: {
        userId,
        symbol: data.symbol,
        exchange: data.exchange,
        triggerPrice: data.triggerPrice,
        orderType: data.orderType,
        limitPrice: data.limitPrice,
        quantity: data.quantity,
        transactionType: data.transactionType,
        product: data.product,
        validity: data.validity || 'GTT',
        expiryDate: data.expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year default
        status: 'ACTIVE',
      },
    });

    this.logger.log(`GTT Order created: ${gttOrder.id} for ${data.symbol}`);

    return gttOrder;
  }

  // Bracket Order (Entry + Target + Stop Loss)
  async createBracketOrder(userId: string, data: {
    symbol: string;
    exchange: string;
    quantity: number;
    entryPrice: number;
    targetPrice: number;
    stopLossPrice: number;
    transactionType: 'BUY' | 'SELL';
    product: 'MIS' | 'NRML';
  }) {
    // Validate prices
    if (data.transactionType === 'BUY') {
      if (data.targetPrice <= data.entryPrice) {
        throw new BadRequestException('Target price must be greater than entry price for BUY');
      }
      if (data.stopLossPrice >= data.entryPrice) {
        throw new BadRequestException('Stop loss price must be less than entry price for BUY');
      }
    } else {
      if (data.targetPrice >= data.entryPrice) {
        throw new BadRequestException('Target price must be less than entry price for SELL');
      }
      if (data.stopLossPrice <= data.entryPrice) {
        throw new BadRequestException('Stop loss price must be greater than entry price for SELL');
      }
    }

    // Create bracket order
    const bracketOrder = await this.prisma.bracketOrder.create({
      data: {
        userId,
        symbol: data.symbol,
        exchange: data.exchange,
        quantity: data.quantity,
        entryPrice: data.entryPrice,
        targetPrice: data.targetPrice,
        stopLossPrice: data.stopLossPrice,
        transactionType: data.transactionType,
        product: data.product,
        status: 'PENDING',
      },
    });

    // Place entry order
    try {
      const entryOrder = await this.brokerService.placeOrder(userId, {
        tradingsymbol: data.symbol,
        exchange: data.exchange,
        transaction_type: data.transactionType,
        quantity: data.quantity,
        order_type: 'LIMIT',
        price: data.entryPrice,
        product: data.product,
      });

      // Update bracket order with entry order ID
      await this.prisma.bracketOrder.update({
        where: { id: bracketOrder.id },
        data: {
          entryOrderId: entryOrder.orderId,
          status: 'ENTRY_PLACED',
        },
      });

      this.logger.log(`Bracket Order created: ${bracketOrder.id} for ${data.symbol}`);

      return bracketOrder;
    } catch (error) {
      // Update status to failed
      await this.prisma.bracketOrder.update({
        where: { id: bracketOrder.id },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  // Cover Order (Entry + Stop Loss)
  async createCoverOrder(userId: string, data: {
    symbol: string;
    exchange: string;
    quantity: number;
    price?: number;
    stopLossPrice: number;
    transactionType: 'BUY' | 'SELL';
  }) {
    // Validate stop loss
    if (data.price) {
      if (data.transactionType === 'BUY' && data.stopLossPrice >= data.price) {
        throw new BadRequestException('Stop loss must be less than entry price for BUY');
      }
      if (data.transactionType === 'SELL' && data.stopLossPrice <= data.price) {
        throw new BadRequestException('Stop loss must be greater than entry price for SELL');
      }
    }

    // Create cover order
    const coverOrder = await this.prisma.coverOrder.create({
      data: {
        userId,
        symbol: data.symbol,
        exchange: data.exchange,
        quantity: data.quantity,
        price: data.price,
        stopLossPrice: data.stopLossPrice,
        transactionType: data.transactionType,
        status: 'PENDING',
      },
    });

    // Place entry order
    try {
      const entryOrder = await this.brokerService.placeOrder(userId, {
        tradingsymbol: data.symbol,
        exchange: data.exchange,
        transaction_type: data.transactionType,
        quantity: data.quantity,
        order_type: data.price ? 'LIMIT' : 'MARKET',
        price: data.price,
        product: 'MIS',
      });

      // Update cover order
      await this.prisma.coverOrder.update({
        where: { id: coverOrder.id },
        data: {
          entryOrderId: entryOrder.orderId,
          status: 'ENTRY_PLACED',
        },
      });

      this.logger.log(`Cover Order created: ${coverOrder.id} for ${data.symbol}`);

      return coverOrder;
    } catch (error) {
      await this.prisma.coverOrder.update({
        where: { id: coverOrder.id },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  // Check GTT orders every minute
  @Cron(CronExpression.EVERY_MINUTE)
  async checkGTTOrders() {
    const activeGTTOrders = await this.prisma.gTTOrder.findMany({
      where: {
        status: 'ACTIVE',
        expiryDate: { gte: new Date() },
      },
    });

    for (const gttOrder of activeGTTOrders) {
      try {
        // Get current market price (you'll need to implement this)
        const currentPrice = await this.getCurrentPrice(gttOrder.symbol);

        // Check if trigger condition is met
        const shouldTrigger = this.checkTriggerCondition(
          currentPrice,
          Number(gttOrder.triggerPrice),
          gttOrder.transactionType,
        );

        if (shouldTrigger) {
          // Place order
          await this.brokerService.placeOrder(gttOrder.userId, {
            tradingsymbol: gttOrder.symbol,
            exchange: gttOrder.exchange,
            transaction_type: gttOrder.transactionType as 'BUY' | 'SELL',
            quantity: Number(gttOrder.quantity),
            order_type: gttOrder.orderType as 'MARKET' | 'LIMIT' | 'SL' | 'SL-M',
            price: gttOrder.limitPrice ? Number(gttOrder.limitPrice) : undefined,
            product: gttOrder.product as 'CNC' | 'MIS' | 'NRML',
          });

          // Update GTT order status
          await this.prisma.gTTOrder.update({
            where: { id: gttOrder.id },
            data: {
              status: 'TRIGGERED',
              triggeredAt: new Date(),
            },
          });

          this.logger.log(`GTT Order triggered: ${gttOrder.id}`);
        }
      } catch (error) {
        this.logger.error(`Error checking GTT order ${gttOrder.id}:`, error.message);
      }
    }
  }

  // Check bracket orders
  @Cron(CronExpression.EVERY_10_SECONDS)
  async checkBracketOrders() {
    const activeBracketOrders = await this.prisma.bracketOrder.findMany({
      where: {
        status: 'ENTRY_FILLED',
      },
    });

    for (const bracketOrder of activeBracketOrders) {
      try {
        const currentPrice = await this.getCurrentPrice(bracketOrder.symbol);

        // Check if target or stop loss is hit
        const hitTarget = this.checkTargetHit(
          currentPrice,
          Number(bracketOrder.targetPrice),
          bracketOrder.transactionType,
        );

        const hitStopLoss = this.checkStopLossHit(
          currentPrice,
          Number(bracketOrder.stopLossPrice),
          bracketOrder.transactionType,
        );

        if (hitTarget || hitStopLoss) {
          // Place exit order
          const exitType = bracketOrder.transactionType === 'BUY' ? 'SELL' : 'BUY';
          
          await this.brokerService.placeOrder(bracketOrder.userId, {
            tradingsymbol: bracketOrder.symbol,
            exchange: bracketOrder.exchange,
            transaction_type: exitType as 'BUY' | 'SELL',
            quantity: Number(bracketOrder.quantity),
            order_type: 'MARKET' as const,
            product: bracketOrder.product as 'CNC' | 'MIS' | 'NRML',
          });

          // Update status
          await this.prisma.bracketOrder.update({
            where: { id: bracketOrder.id },
            data: {
              status: hitTarget ? 'TARGET_HIT' : 'STOP_LOSS_HIT',
              exitedAt: new Date(),
            },
          });

          this.logger.log(`Bracket Order ${hitTarget ? 'target' : 'stop loss'} hit: ${bracketOrder.id}`);
        }
      } catch (error) {
        this.logger.error(`Error checking bracket order ${bracketOrder.id}:`, error.message);
      }
    }
  }

  // Helper methods
  private async getCurrentPrice(symbol: string): Promise<number> {
    // Implement actual price fetching from market data provider
    // For now, return a placeholder
    return 1000;
  }

  private checkTriggerCondition(currentPrice: number, triggerPrice: number, transactionType: string): boolean {
    if (transactionType === 'BUY') {
      return currentPrice <= triggerPrice;
    } else {
      return currentPrice >= triggerPrice;
    }
  }

  private checkTargetHit(currentPrice: number, targetPrice: number, transactionType: string): boolean {
    if (transactionType === 'BUY') {
      return currentPrice >= targetPrice;
    } else {
      return currentPrice <= targetPrice;
    }
  }

  private checkStopLossHit(currentPrice: number, stopLossPrice: number, transactionType: string): boolean {
    if (transactionType === 'BUY') {
      return currentPrice <= stopLossPrice;
    } else {
      return currentPrice >= stopLossPrice;
    }
  }

  // Get user's advanced orders
  async getUserAdvancedOrders(userId: string) {
    const [gttOrders, bracketOrders, coverOrders] = await Promise.all([
      this.prisma.gTTOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.bracketOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.coverOrder.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      gttOrders,
      bracketOrders,
      coverOrders,
    };
  }

  // Cancel GTT order
  async cancelGTTOrder(userId: string, orderId: string) {
    const order = await this.prisma.gTTOrder.findFirst({
      where: { id: orderId, userId },
    });

    if (!order) {
      throw new NotFoundException('GTT order not found');
    }

    await this.prisma.gTTOrder.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    return { success: true, message: 'GTT order cancelled' };
  }
}
