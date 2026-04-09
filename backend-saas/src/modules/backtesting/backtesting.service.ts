import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { GrpcClientService } from '../../grpc/grpc-client.service';
import { MarketDataService } from '../market-data/market-data.service';

@Injectable()
export class BacktestingService {
  private readonly logger = new Logger(BacktestingService.name);

  constructor(
    private prisma: PrismaService,
    private grpcClient: GrpcClientService,
    private marketDataService: MarketDataService,
  ) {}

  async create(userId: string, data: any) {
    // Validate strategy exists
    const strategy = await this.prisma.strategy.findFirst({
      where: { id: data.strategyId, userId },
    });

    if (!strategy) {
      throw new NotFoundException('Strategy not found');
    }

    // Create backtest record
    const backtest = await this.prisma.backtest.create({
      data: {
        userId,
        strategyId: data.strategyId,
        name: data.name || `Backtest ${new Date().toISOString()}`,
        symbols: Array.isArray(data.symbols) ? data.symbols : [data.symbol],
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        initialCapital: data.initialCapital,
        status: 'pending',
      },
    });

    // Run backtest using Golang engine with real market data
    this.runBacktest(backtest.id, strategy).catch(error => {
      console.error('Backtest failed:', error);
      this.prisma.backtest.update({
        where: { id: backtest.id },
        data: { status: 'failed' },
      });
    });

    return backtest;
  }

  private async runBacktest(backtestId: string, strategy: any) {
    // Update status to running
    await this.prisma.backtest.update({
      where: { id: backtestId },
      data: { 
        status: 'running',
        startedAt: new Date(),
      },
    });

    try {
      const backtest = await this.prisma.backtest.findUnique({
        where: { id: backtestId },
      });

      // Get historical market data for the symbol from Yahoo Finance
      const symbol = backtest.symbols[0];
      
      this.logger.log(`Fetching real market data for ${symbol} from Yahoo Finance`);
      
      const marketData = await this.marketDataService.getOHLCVData(
        symbol,
        backtest.startDate,
        backtest.endDate,
        '1d',
      );

      if (!marketData || marketData.length === 0) {
        throw new Error(`No market data available for ${symbol}. Please check the symbol and date range.`);
      }

      this.logger.log(`✅ Fetched ${marketData.length} real candles for ${symbol} from Yahoo Finance`);

      // Convert market data to gRPC format
      const grpcMarketData = marketData.map(candle => ({
        timestamp: Math.floor(new Date(candle.timestamp).getTime() / 1000),
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
      }));

      // Call Golang engine to run backtest with REAL Yahoo Finance data
      const progressUpdates = await this.grpcClient.runBacktest({
        backtestId: backtestId,
        strategyId: strategy.id,
        startDate: backtest.startDate.getTime(),
        endDate: backtest.endDate.getTime(),
        initialCapital: Number(backtest.initialCapital),
        symbols: backtest.symbols,
        marketData: grpcMarketData, // Real Yahoo Finance data
      });

      this.logger.log(`📈 Backtest progress updates:`, progressUpdates.length);

      // Get final results from Golang
      const results = await this.grpcClient.getBacktestResults(backtestId);

      this.logger.log(`📊 Backtest results:`, {
        totalTrades: results.result.total_trades,
        winRate: results.result.win_rate,
        totalReturn: results.result.total_return,
      });

      // Update backtest status
      await this.prisma.backtest.update({
        where: { id: backtestId },
        data: {
          status: 'completed',
          progress: 100,
          completedAt: new Date(),
        },
      });

      // Save results to database
      await this.prisma.backtestResult.create({
        data: {
          backtestId,
          totalTrades: results.result.total_trades || 0,
          winningTrades: results.result.winning_trades || 0,
          losingTrades: results.result.losing_trades || 0,
          winRate: results.result.win_rate || 0,
          totalPnl: results.result.total_pnl || 0,
          totalReturn: results.result.total_return || 0,
          profitFactor: results.result.profit_factor || 0,
          maxDrawdown: results.result.max_drawdown || 0,
          sharpeRatio: results.result.sharpe_ratio || 0,
          sortinoRatio: results.result.sortino_ratio || 0,
          maxDrawdownDuration: results.result.max_drawdown_duration || 0,
          avgWin: results.result.avg_win || 0,
          avgLoss: results.result.avg_loss || 0,
          largestWin: results.result.largest_win || 0,
          largestLoss: results.result.largest_loss || 0,
          avgTradeDuration: results.result.avg_trade_duration || 0,
          equityCurve: results.result.equity_curve || { data: [] },
        },
      });

      this.logger.log(`✅ Backtest ${backtestId} completed successfully with ${results.result.total_trades} trades using REAL Yahoo Finance data`);
    } catch (error) {
      this.logger.error(`❌ Backtest ${backtestId} failed:`, error.message);
      
      // Update status to failed with error message
      await this.prisma.backtest.update({
        where: { id: backtestId },
        data: { 
          status: 'failed',
          errorMessage: error.message || 'Backtest failed',
        },
      });

      throw error;
    }
  }

  async findAll(userId: string, strategyId?: string) {
    const where: any = { userId };
    if (strategyId) where.strategyId = strategyId;

    return this.prisma.backtest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        strategy: { select: { name: true } },
        results: true,
      },
    });
  }

  async findOne(id: string, userId: string) {
    const backtest = await this.prisma.backtest.findFirst({
      where: { id, userId },
      include: {
        strategy: true,
        results: true,
      },
    });

    if (!backtest) {
      throw new NotFoundException('Backtest not found');
    }

    return backtest;
  }

  async delete(id: string, userId: string) {
    const backtest = await this.prisma.backtest.findFirst({
      where: { id, userId },
    });

    if (!backtest) {
      throw new NotFoundException('Backtest not found');
    }

    return this.prisma.backtest.delete({
      where: { id },
    });
  }

  async getComparison(userId: string, backtestIds: string[]) {
    const backtests = await this.prisma.backtest.findMany({
      where: {
        id: { in: backtestIds },
        userId,
      },
      include: {
        strategy: { select: { name: true } },
        results: true,
      },
    });

    if (backtests.length === 0) {
      throw new NotFoundException('No backtests found');
    }

    return backtests.map(bt => ({
      id: bt.id,
      strategyName: bt.strategy.name,
      symbols: bt.symbols,
      totalReturn: bt.results?.totalReturn || 0,
      winRate: bt.results?.winRate || 0,
      sharpeRatio: bt.results?.sharpeRatio || 0,
      maxDrawdown: bt.results?.maxDrawdown || 0,
      totalTrades: bt.results?.totalTrades || 0,
    }));
  }
}
