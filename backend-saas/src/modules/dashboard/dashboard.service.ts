import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats(userId: string) {
    // Get all user portfolios
    const portfolios = await this.prisma.portfolio.findMany({
      where: { userId },
      include: {
        positions: { where: { status: 'open' } },
      },
    });

    // Calculate total portfolio value
    const totalPortfolioValue = portfolios.reduce(
      (sum, p) => sum + Number(p.currentCapital),
      0,
    );

    // Calculate total P&L
    const totalPnl = portfolios.reduce((sum, p) => sum + Number(p.totalPnl), 0);
    const totalInitialCapital = portfolios.reduce(
      (sum, p) => sum + Number(p.initialCapital),
      0,
    );
    const totalPnlPercent =
      totalInitialCapital > 0 ? (totalPnl / totalInitialCapital) * 100 : 0;

    // Get active strategies
    const activeStrategies = await this.prisma.strategy.count({
      where: { userId, status: 'active' },
    });

    // Get recent trades
    const recentTrades = await this.prisma.trade.findMany({
      where: {
        portfolio: { userId },
      },
      orderBy: { executedAt: 'desc' },
      take: 5,
    });

    // Calculate overall win rate
    const allTrades = await this.prisma.trade.findMany({
      where: {
        portfolio: { userId },
      },
    });

    const winningTrades = allTrades.filter((t) => Number(t.pnl) > 0).length;
    const winRate = allTrades.length > 0 ? (winningTrades / allTrades.length) * 100 : 0;

    // Get active strategies with stats
    const strategiesWithStats = await this.prisma.strategy.findMany({
      where: { userId, status: 'active' },
      take: 5,
      include: {
        backtests: {
          where: { status: 'completed' },
          include: { results: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const activeStrategiesList = strategiesWithStats.map((strategy) => {
      const latestBacktest = strategy.backtests[0];
      return {
        id: strategy.id,
        name: strategy.name,
        status: strategy.status,
        symbols: strategy.symbols,
        pnl: latestBacktest?.results?.totalPnl
          ? Number(latestBacktest.results.totalPnl)
          : 0,
        winRate: latestBacktest?.results?.winRate
          ? Number(latestBacktest.results.winRate)
          : 0,
        totalTrades: latestBacktest?.results?.totalTrades || 0,
      };
    });

    // If no portfolios or trades, use backtest data for dashboard
    if (portfolios.length === 0 && allTrades.length === 0) {
      // Get recent backtests to show something
      const recentBacktests = await this.prisma.backtest.findMany({
        where: { userId, status: 'completed' },
        include: { results: true, strategy: true },
        orderBy: { completedAt: 'desc' },
        take: 5,
      });

      const backtestStats = recentBacktests.reduce(
        (acc, bt) => {
          if (bt.results) {
            acc.totalTrades += bt.results.totalTrades || 0;
            acc.totalPnl += Number(bt.results.totalPnl) || 0;
            acc.winningTrades += bt.results.winningTrades || 0;
          }
          return acc;
        },
        { totalTrades: 0, totalPnl: 0, winningTrades: 0 },
      );

      const backtestWinRate =
        backtestStats.totalTrades > 0
          ? (backtestStats.winningTrades / backtestStats.totalTrades) * 100
          : 0;

      return {
        totalPortfolioValue: 100000, // Default initial capital
        totalPnl: backtestStats.totalPnl,
        totalPnlPercent: (backtestStats.totalPnl / 100000) * 100,
        activeStrategies: await this.prisma.strategy.count({ where: { userId } }),
        winRate: Number(backtestWinRate.toFixed(2)),
        recentTrades: [], // No real trades yet
        activeStrategiesList: strategiesWithStats.map((strategy) => {
          const latestBacktest = strategy.backtests[0];
          return {
            id: strategy.id,
            name: strategy.name,
            status: 'draft', // Show as draft since not live
            symbols: strategy.symbols,
            pnl: latestBacktest?.results?.totalPnl
              ? Number(latestBacktest.results.totalPnl)
              : 0,
            winRate: latestBacktest?.results?.winRate
              ? Number(latestBacktest.results.winRate)
              : 0,
            totalTrades: latestBacktest?.results?.totalTrades || 0,
          };
        }),
      };
    }

    return {
      totalPortfolioValue: Number(totalPortfolioValue.toFixed(2)),
      totalPnl: Number(totalPnl.toFixed(2)),
      totalPnlPercent: Number(totalPnlPercent.toFixed(2)),
      activeStrategies,
      winRate: Number(winRate.toFixed(2)),
      recentTrades: recentTrades.map((trade) => ({
        id: trade.id,
        symbol: trade.symbol,
        side: trade.side,
        quantity: Number(trade.quantity),
        price: Number(trade.price),
        pnl: Number(trade.pnl),
        executedAt: trade.executedAt.toISOString(),
      })),
      activeStrategiesList,
    };
  }
}
