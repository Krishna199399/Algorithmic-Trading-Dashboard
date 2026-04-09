import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MarketDataService } from '../market-data/market-data.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class PaperTradingService {
  private readonly logger = new Logger(PaperTradingService.name);
  private readonly COMMISSION_RATE = 0.001; // 0.1% commission

  constructor(
    private prisma: PrismaService,
    private marketDataService: MarketDataService,
  ) {}

  // Create paper portfolio
  async createPortfolio(userId: string, data: any) {
    const portfolio = await this.prisma.paperPortfolio.create({
      data: {
        userId,
        name: data.name,
        description: data.description,
        initialCapital: data.initialCapital,
        currentCapital: data.initialCapital,
        status: 'active',
      },
    });

    this.logger.log(`Created paper portfolio ${portfolio.id} for user ${userId}`);
    return portfolio;
  }

  // Get all portfolios for user
  async getPortfolios(userId: string) {
    return this.prisma.paperPortfolio.findMany({
      where: { userId },
      include: {
        positions: {
          where: { status: 'open' },
        },
        _count: {
          select: {
            orders: true,
            trades: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get portfolio by ID
  async getPortfolio(id: string, userId: string) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id, userId },
      include: {
        positions: {
          where: { status: 'open' },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        trades: {
          orderBy: { executedAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Paper portfolio not found');
    }

    return portfolio;
  }

  // Place paper order
  async placeOrder(userId: string, data: any) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id: data.portfolioId, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Paper portfolio not found');
    }

    if (portfolio.status !== 'active') {
      throw new BadRequestException('Portfolio is not active');
    }

    // Get current market price
    const currentPrice = await this.marketDataService.getCurrentPrice(data.symbol);

    // Validate order
    const orderValue = Number(data.quantity) * currentPrice;
    const commission = orderValue * this.COMMISSION_RATE;
    const totalCost = orderValue + commission;

    if (data.side === 'buy' && totalCost > Number(portfolio.currentCapital)) {
      throw new BadRequestException('Insufficient capital');
    }

    // Create order
    const order = await this.prisma.paperOrder.create({
      data: {
        portfolioId: data.portfolioId,
        symbol: data.symbol.toUpperCase(),
        side: data.side,
        type: data.type || 'market',
        quantity: data.quantity,
        limitPrice: data.limitPrice,
        stopPrice: data.stopPrice,
        status: 'pending',
        submittedAt: new Date(),
      },
    });

    this.logger.log(`Created paper order ${order.id} for ${data.symbol}`);

    // Execute market orders immediately
    if (order.type === 'market') {
      await this.executeOrder(order.id);
    }

    return order;
  }

  // Execute paper order
  async executeOrder(orderId: string) {
    const order = await this.prisma.paperOrder.findUnique({
      where: { id: orderId },
      include: { portfolio: true },
    });

    if (!order || order.status !== 'pending') {
      return;
    }

    try {
      // Get current market price
      const currentPrice = await this.marketDataService.getCurrentPrice(order.symbol);

      // Check if limit/stop conditions are met
      if (order.type === 'limit') {
        if (order.side === 'buy' && currentPrice > Number(order.limitPrice)) {
          return; // Price too high
        }
        if (order.side === 'sell' && currentPrice < Number(order.limitPrice)) {
          return; // Price too low
        }
      }

      const fillPrice = order.type === 'limit' ? Number(order.limitPrice) : currentPrice;
      const quantity = Number(order.quantity);
      const orderValue = quantity * fillPrice;
      const commission = orderValue * this.COMMISSION_RATE;

      // Update order
      await this.prisma.paperOrder.update({
        where: { id: orderId },
        data: {
          status: 'filled',
          filledQuantity: quantity,
          avgFillPrice: fillPrice,
          filledAt: new Date(),
        },
      });

      // Create trade
      const trade = await this.prisma.paperTrade.create({
        data: {
          portfolioId: order.portfolioId,
          orderId: order.id,
          symbol: order.symbol,
          side: order.side,
          quantity,
          price: fillPrice,
          commission,
          executedAt: new Date(),
        },
      });

      // Update or create position
      if (order.side === 'buy') {
        await this.handleBuyOrder(order, trade, fillPrice, quantity);
      } else {
        await this.handleSellOrder(order, trade, fillPrice, quantity);
      }

      // Update portfolio capital
      const capitalChange = order.side === 'buy' 
        ? -(orderValue + commission)
        : (orderValue - commission);

      await this.prisma.paperPortfolio.update({
        where: { id: order.portfolioId },
        data: {
          currentCapital: {
            increment: capitalChange,
          },
        },
      });

      this.logger.log(`Executed paper order ${orderId}: ${order.side} ${quantity} ${order.symbol} @ ${fillPrice}`);
    } catch (error) {
      this.logger.error(`Failed to execute order ${orderId}:`, error.message);
      
      await this.prisma.paperOrder.update({
        where: { id: orderId },
        data: {
          status: 'failed',
        },
      });
    }
  }

  // Handle buy order
  private async handleBuyOrder(order: any, trade: any, fillPrice: number, quantity: number) {
    // Check if position exists
    const existingPosition = await this.prisma.paperPosition.findFirst({
      where: {
        portfolioId: order.portfolioId,
        symbol: order.symbol,
        status: 'open',
      },
    });

    if (existingPosition) {
      // Update existing position
      const totalQuantity = Number(existingPosition.quantity) + quantity;
      const totalCost = (Number(existingPosition.avgEntryPrice) * Number(existingPosition.quantity)) + (fillPrice * quantity);
      const newAvgPrice = totalCost / totalQuantity;

      await this.prisma.paperPosition.update({
        where: { id: existingPosition.id },
        data: {
          quantity: totalQuantity,
          avgEntryPrice: newAvgPrice,
          updatedAt: new Date(),
        },
      });

      await this.prisma.paperTrade.update({
        where: { id: trade.id },
        data: { positionId: existingPosition.id },
      });
    } else {
      // Create new position
      const position = await this.prisma.paperPosition.create({
        data: {
          portfolioId: order.portfolioId,
          symbol: order.symbol,
          side: 'long',
          quantity,
          avgEntryPrice: fillPrice,
          currentPrice: fillPrice,
          openedAt: new Date(),
          status: 'open',
        },
      });

      await this.prisma.paperTrade.update({
        where: { id: trade.id },
        data: { positionId: position.id },
      });
    }
  }

  // Handle sell order
  private async handleSellOrder(order: any, trade: any, fillPrice: number, quantity: number) {
    const position = await this.prisma.paperPosition.findFirst({
      where: {
        portfolioId: order.portfolioId,
        symbol: order.symbol,
        status: 'open',
      },
    });

    if (!position) {
      throw new BadRequestException('No open position to sell');
    }

    if (Number(position.quantity) < quantity) {
      throw new BadRequestException('Insufficient quantity in position');
    }

    // Calculate P&L
    const pnl = (fillPrice - Number(position.avgEntryPrice)) * quantity;
    const pnlPercent = (pnl / (Number(position.avgEntryPrice) * quantity)) * 100;

    await this.prisma.paperTrade.update({
      where: { id: trade.id },
      data: {
        positionId: position.id,
        pnl,
      },
    });

    // Update position
    const remainingQuantity = Number(position.quantity) - quantity;

    if (remainingQuantity === 0) {
      // Close position
      await this.prisma.paperPosition.update({
        where: { id: position.id },
        data: {
          quantity: 0,
          realizedPnl: { increment: pnl },
          closedAt: new Date(),
          status: 'closed',
        },
      });
    } else {
      // Reduce position
      await this.prisma.paperPosition.update({
        where: { id: position.id },
        data: {
          quantity: remainingQuantity,
          realizedPnl: { increment: pnl },
        },
      });
    }

    // Update portfolio P&L
    await this.prisma.paperPortfolio.update({
      where: { id: order.portfolioId },
      data: {
        totalPnl: { increment: pnl },
      },
    });
  }

  // Cancel order
  async cancelOrder(orderId: string, userId: string) {
    const order = await this.prisma.paperOrder.findFirst({
      where: {
        id: orderId,
        portfolio: { userId },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== 'pending') {
      throw new BadRequestException('Order cannot be cancelled');
    }

    await this.prisma.paperOrder.update({
      where: { id: orderId },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
      },
    });

    this.logger.log(`Cancelled paper order ${orderId}`);
    return { success: true };
  }

  // Get positions
  async getPositions(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id: portfolioId, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.paperPosition.findMany({
      where: { portfolioId },
      orderBy: { openedAt: 'desc' },
    });
  }

  // Get orders
  async getOrders(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id: portfolioId, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.paperOrder.findMany({
      where: { portfolioId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  // Get trades
  async getTrades(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id: portfolioId, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.paperTrade.findMany({
      where: { portfolioId },
      orderBy: { executedAt: 'desc' },
      take: 100,
    });
  }

  // Update positions with current prices (runs every minute)
  @Cron(CronExpression.EVERY_MINUTE)
  async updatePositionPrices() {
    try {
      const openPositions = await this.prisma.paperPosition.findMany({
        where: { status: 'open' },
        include: { portfolio: true },
      });

      for (const position of openPositions) {
        try {
          const currentPrice = await this.marketDataService.getCurrentPrice(position.symbol);
          const unrealizedPnl = (currentPrice - Number(position.avgEntryPrice)) * Number(position.quantity);
          const unrealizedPnlPercent = (unrealizedPnl / (Number(position.avgEntryPrice) * Number(position.quantity))) * 100;

          await this.prisma.paperPosition.update({
            where: { id: position.id },
            data: {
              currentPrice,
              unrealizedPnl,
              unrealizedPnlPercent,
            },
          });
        } catch (error) {
          this.logger.error(`Failed to update position ${position.id}:`, error.message);
        }
      }

      // Update portfolio totals
      const portfolios = await this.prisma.paperPortfolio.findMany({
        where: { status: 'active' },
        include: {
          positions: {
            where: { status: 'open' },
          },
        },
      });

      for (const portfolio of portfolios) {
        const totalUnrealizedPnl = portfolio.positions.reduce(
          (sum, pos) => sum + Number(pos.unrealizedPnl || 0),
          0
        );

        const totalPnl = Number(portfolio.totalPnl) + totalUnrealizedPnl;
        const totalPnlPercent = (totalPnl / Number(portfolio.initialCapital)) * 100;

        await this.prisma.paperPortfolio.update({
          where: { id: portfolio.id },
          data: {
            totalPnlPercent,
          },
        });
      }

      // Only log if there were positions to update
      if (openPositions.length > 0) {
        this.logger.log(`Updated ${openPositions.length} paper positions`);
      }
    } catch (error) {
      this.logger.error('Failed to update position prices:', error.message);
    }
  }

  // Get portfolio statistics
  async getStatistics(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.paperPortfolio.findFirst({
      where: { id: portfolioId, userId },
      include: {
        positions: true,
        trades: true,
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const trades = portfolio.trades;
    const winningTrades = trades.filter(t => Number(t.pnl || 0) > 0);
    const losingTrades = trades.filter(t => Number(t.pnl || 0) < 0);

    const totalPnl = trades.reduce((sum, t) => sum + Number(t.pnl || 0), 0);
    const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;
    const avgWin = winningTrades.length > 0
      ? winningTrades.reduce((sum, t) => sum + Number(t.pnl || 0), 0) / winningTrades.length
      : 0;
    const avgLoss = losingTrades.length > 0
      ? losingTrades.reduce((sum, t) => sum + Number(t.pnl || 0), 0) / losingTrades.length
      : 0;

    const openPositions = portfolio.positions.filter(p => p.status === 'open');
    const totalUnrealizedPnl = openPositions.reduce(
      (sum, pos) => sum + Number(pos.unrealizedPnl || 0),
      0
    );

    return {
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length,
      winRate: Number(winRate.toFixed(2)),
      totalPnl: Number(totalPnl.toFixed(2)),
      totalPnlPercent: Number(((totalPnl / Number(portfolio.initialCapital)) * 100).toFixed(2)),
      avgWin: Number(avgWin.toFixed(2)),
      avgLoss: Number(avgLoss.toFixed(2)),
      openPositions: openPositions.length,
      totalUnrealizedPnl: Number(totalUnrealizedPnl.toFixed(2)),
      currentCapital: Number(portfolio.currentCapital),
      initialCapital: Number(portfolio.initialCapital),
    };
  }
}
