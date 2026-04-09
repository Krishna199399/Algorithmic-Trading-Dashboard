import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, data: any) {
    // Validate portfolio belongs to user
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { id: data.portfolioId, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    // For paper trading, simulate order execution
    if (portfolio.type === 'paper') {
      return this.createPaperOrder(userId, data, portfolio);
    }

    // For live trading, integrate with broker API
    return this.createLiveOrder(userId, data, portfolio);
  }

  private async createPaperOrder(userId: string, data: any, portfolio: any) {
    // Create order
    const order = await this.prisma.order.create({
      data: {
        userId,
        portfolioId: data.portfolioId,
        strategyId: data.strategyId,
        symbol: data.symbol,
        side: data.side, // 'buy' or 'sell'
        type: data.type, // 'market', 'limit', 'stop'
        quantity: data.quantity,
        limitPrice: data.limitPrice,
        stopPrice: data.stopPrice,
        timeInForce: data.timeInForce || 'day',
        status: 'pending',
      },
    });

    // Simulate immediate execution for market orders
    if (data.type === 'market') {
      await this.executePaperOrder(order.id, data.currentPrice || data.limitPrice);
    }

    return order;
  }

  private async createLiveOrder(userId: string, data: any, portfolio: any) {
    // TODO: Integrate with broker API (Zerodha, Upstox, etc.)
    throw new BadRequestException('Live trading not yet implemented');
  }

  async executePaperOrder(orderId: string, executionPrice: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { portfolio: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Update order status
    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'filled',
        filledQuantity: order.quantity,
        avgFillPrice: executionPrice,
        filledAt: new Date(),
      },
    });

    // Create trade record
    const trade = await this.prisma.trade.create({
      data: {
        userId: order.userId,
        portfolioId: order.portfolioId,
        strategyId: order.strategyId,
        orderId: order.id,
        positionId: order.positionId,
        symbol: order.symbol,
        side: order.side,
        quantity: order.quantity,
        price: executionPrice,
        commission: this.calculateCommission(Number(order.quantity), executionPrice),
        executedAt: new Date(),
      },
    });

    // Update or create position
    await this.updatePosition(order, executionPrice);

    // Update portfolio capital
    await this.updatePortfolioCapital(order.portfolioId, order, executionPrice);

    return trade;
  }

  private async updatePosition(order: any, executionPrice: number) {
    const existingPosition = await this.prisma.position.findFirst({
      where: {
        portfolioId: order.portfolioId,
        symbol: order.symbol,
        status: 'open',
      },
    });

    if (order.side === 'buy') {
      if (existingPosition) {
        // Add to existing position
        const newQuantity = Number(existingPosition.quantity) + Number(order.quantity);
        const newAvgPrice =
          (Number(existingPosition.avgEntryPrice) * Number(existingPosition.quantity) +
            executionPrice * Number(order.quantity)) /
          newQuantity;

        await this.prisma.position.update({
          where: { id: existingPosition.id },
          data: {
            quantity: newQuantity,
            avgEntryPrice: newAvgPrice,
            currentPrice: executionPrice,
          },
        });
      } else {
        // Create new position
        await this.prisma.position.create({
          data: {
            portfolioId: order.portfolioId,
            strategyId: order.strategyId,
            symbol: order.symbol,
            side: 'long',
            quantity: order.quantity,
            avgEntryPrice: executionPrice,
            currentPrice: executionPrice,
            openedAt: new Date(),
            status: 'open',
          },
        });
      }
    } else if (order.side === 'sell' && existingPosition) {
      // Reduce or close position
      const newQuantity = Number(existingPosition.quantity) - Number(order.quantity);

      if (newQuantity <= 0) {
        // Close position
        const pnl =
          (executionPrice - Number(existingPosition.avgEntryPrice)) *
          Number(existingPosition.quantity);

        await this.prisma.position.update({
          where: { id: existingPosition.id },
          data: {
            status: 'closed',
            closedAt: new Date(),
            realizedPnl: pnl,
          },
        });
      } else {
        // Reduce position
        await this.prisma.position.update({
          where: { id: existingPosition.id },
          data: {
            quantity: newQuantity,
            currentPrice: executionPrice,
          },
        });
      }
    }
  }

  private async updatePortfolioCapital(portfolioId: string, order: any, executionPrice: number) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id: portfolioId },
    });

    if (!portfolio) return;

    const tradeValue = Number(order.quantity) * executionPrice;
    const commission = this.calculateCommission(order.quantity, executionPrice);

    let newCapital = Number(portfolio.currentCapital);

    if (order.side === 'buy') {
      newCapital -= tradeValue + commission;
    } else {
      newCapital += tradeValue - commission;
    }

    await this.prisma.portfolio.update({
      where: { id: portfolioId },
      data: { currentCapital: newCapital },
    });
  }

  private calculateCommission(quantity: number, price: number): number {
    // Simple commission: 0.1% of trade value
    return Number(quantity) * price * 0.001;
  }

  async findAll(userId: string, portfolioId?: string) {
    const where: any = { userId };
    if (portfolioId) {
      where.portfolioId = portfolioId;
    }

    return this.prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async findOne(id: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async cancel(id: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === 'filled') {
      throw new BadRequestException('Cannot cancel filled order');
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
      },
    });
  }
}
