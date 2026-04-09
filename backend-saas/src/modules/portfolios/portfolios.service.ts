import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class PortfoliosService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, data: any) {
    return this.prisma.portfolio.create({
      data: {
        userId,
        name: data.name,
        type: data.type, // 'paper' or 'live'
        broker: data.broker,
        brokerAccountId: data.brokerAccountId,
        initialCapital: data.initialCapital,
        currentCapital: data.initialCapital,
        totalPnl: 0,
        status: 'active',
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.portfolio.findMany({
      where: { userId },
      include: {
        positions: {
          where: { status: 'open' },
        },
        _count: {
          select: {
            positions: true,
            orders: true,
            trades: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { id, userId },
      include: {
        positions: {
          where: { status: 'open' },
          orderBy: { openedAt: 'desc' },
        },
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        trades: {
          orderBy: { executedAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return portfolio;
  }

  async update(id: string, userId: string, data: any) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { id, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.portfolio.update({
      where: { id },
      data,
    });
  }

  async delete(id: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { id, userId },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return this.prisma.portfolio.delete({
      where: { id },
    });
  }

  async getPerformance(id: string, userId: string) {
    const portfolio = await this.findOne(id, userId);

    const trades = await this.prisma.trade.findMany({
      where: { portfolioId: id },
      orderBy: { executedAt: 'asc' },
    });

    // Calculate performance metrics
    const totalTrades = trades.length;
    const winningTrades = trades.filter((t) => t.pnl && Number(t.pnl) > 0).length;
    const losingTrades = trades.filter((t) => t.pnl && Number(t.pnl) < 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

    const totalPnl = trades.reduce((sum, t) => sum + (Number(t.pnl) || 0), 0);
    const totalReturn = Number(portfolio.initialCapital) > 0 
      ? (totalPnl / Number(portfolio.initialCapital)) * 100 
      : 0;

    return {
      portfolio,
      metrics: {
        totalTrades,
        winningTrades,
        losingTrades,
        winRate: Number(winRate.toFixed(2)),
        totalPnl: Number(totalPnl.toFixed(2)),
        totalReturn: Number(totalReturn.toFixed(2)),
        currentCapital: Number(portfolio.currentCapital),
        initialCapital: Number(portfolio.initialCapital),
      },
    };
  }
}
