import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class TradesService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, filters?: { portfolioId?: string; strategyId?: string; symbol?: string }) {
    const where: any = { userId };
    
    if (filters?.portfolioId) where.portfolioId = filters.portfolioId;
    if (filters?.strategyId) where.strategyId = filters.strategyId;
    if (filters?.symbol) where.symbol = filters.symbol;

    return this.prisma.trade.findMany({
      where,
      orderBy: { executedAt: 'desc' },
      take: 100,
      include: {
        portfolio: { select: { name: true } },
        strategy: { select: { name: true } },
      },
    });
  }

  async findOne(id: string, userId: string) {
    const trade = await this.prisma.trade.findFirst({
      where: { id, userId },
      include: {
        portfolio: true,
        strategy: true,
        order: true,
      },
    });

    if (!trade) {
      throw new NotFoundException('Trade not found');
    }

    return trade;
  }

  async getStatistics(userId: string, portfolioId?: string) {
    const where: any = { userId };
    if (portfolioId) where.portfolioId = portfolioId;

    const trades = await this.prisma.trade.findMany({ where });

    const totalTrades = trades.length;
    const buyTrades = trades.filter(t => t.side === 'buy').length;
    const sellTrades = trades.filter(t => t.side === 'sell').length;
    
    const totalVolume = trades.reduce((sum, t) => sum + Number(t.quantity) * Number(t.price), 0);
    const totalCommission = trades.reduce((sum, t) => sum + Number(t.commission), 0);

    return {
      totalTrades,
      buyTrades,
      sellTrades,
      totalVolume,
      totalCommission,
      avgTradeSize: totalTrades > 0 ? totalVolume / totalTrades : 0,
    };
  }

  async getTradesBySymbol(userId: string, portfolioId?: string) {
    const where: any = { userId };
    if (portfolioId) where.portfolioId = portfolioId;

    const trades = await this.prisma.trade.findMany({ where });

    const bySymbol = trades.reduce((acc, trade) => {
      if (!acc[trade.symbol]) {
        acc[trade.symbol] = { symbol: trade.symbol, count: 0, volume: 0 };
      }
      acc[trade.symbol].count++;
      acc[trade.symbol].volume += Number(trade.quantity) * Number(trade.price);
      return acc;
    }, {} as Record<string, any>);

    return Object.values(bySymbol);
  }
}
