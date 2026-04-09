import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { join } from 'path';

@Injectable()
export class GrpcClientService implements OnModuleInit, OnModuleDestroy {
  private client: any;
  private readonly PROTO_PATH = join(process.cwd(), '..', 'backend-trading', 'proto', 'trading.proto');
  private readonly GRPC_URL = process.env.GRPC_URL || 'localhost:50051';

  async onModuleInit() {
    await this.initializeClient();
  }

  onModuleDestroy() {
    if (this.client) {
      this.client.close();
    }
  }

  private async initializeClient() {
    try {
      // Load proto file
      const packageDefinition = protoLoader.loadSync(this.PROTO_PATH, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      });

      const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as any;
      
      // Create client
      this.client = new protoDescriptor.trading.TradingService(
        this.GRPC_URL,
        grpc.credentials.createInsecure(),
      );

      console.log('✅ gRPC Client connected to Golang engine');
    } catch (error) {
      console.error('❌ Failed to initialize gRPC client:', error);
      throw error;
    }
  }

  // Health Check
  async healthCheck(): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.HealthCheck({}, (error: any, response: any) => {
        if (error) reject(error);
        else resolve(response);
      });
    });
  }

  // Execute Strategy
  async executeStrategy(params: {
    strategyId: string;
    symbol: string;
    marketData: Array<{
      timestamp: number;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
    }>;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.ExecuteStrategy(
        {
          strategy_id: params.strategyId,
          symbol: params.symbol,
          market_data: params.marketData,
        },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Run Backtest (Streaming)
  async runBacktest(params: {
    backtestId: string;
    strategyId: string;
    startDate: number;
    endDate: number;
    initialCapital: number;
    symbols: string[];
    marketData?: Array<{
      timestamp: number;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
    }>;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      const call = this.client.RunBacktest({
        backtest_id: params.backtestId,
        strategy_id: params.strategyId,
        start_date: params.startDate,
        end_date: params.endDate,
        initial_capital: params.initialCapital,
        symbols: params.symbols,
        market_data: params.marketData || [],
      });

      const progressUpdates: any[] = [];

      call.on('data', (progress: any) => {
        console.log(`📊 Backtest progress: ${progress.progress}% - ${progress.message}`);
        progressUpdates.push(progress);
      });

      call.on('end', () => {
        resolve(progressUpdates);
      });

      call.on('error', (error: any) => {
        reject(error);
      });
    });
  }

  // Get Backtest Results
  async getBacktestResults(backtestId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.GetBacktestResults(
        { backtest_id: backtestId },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Place Order
  async placeOrder(params: {
    portfolioId: string;
    strategyId: string;
    symbol: string;
    side: string;
    type: string;
    quantity: number;
    limitPrice?: number;
    stopPrice?: number;
    timeInForce: string;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.PlaceOrder(
        {
          portfolio_id: params.portfolioId,
          strategy_id: params.strategyId,
          symbol: params.symbol,
          side: params.side,
          type: params.type,
          quantity: params.quantity,
          limit_price: params.limitPrice || 0,
          stop_price: params.stopPrice || 0,
          time_in_force: params.timeInForce,
        },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Cancel Order
  async cancelOrder(orderId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.CancelOrder(
        { order_id: orderId },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Get Order
  async getOrder(orderId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.GetOrder(
        { order_id: orderId },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Get Market Data
  async getMarketData(params: {
    symbol: string;
    timeframe: string;
    startDate: number;
    endDate: number;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.GetMarketData(
        {
          symbol: params.symbol,
          timeframe: params.timeframe,
          start_date: params.startDate,
          end_date: params.endDate,
        },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Check Risk
  async checkRisk(params: {
    orderId: string;
    portfolioId: string;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.CheckRisk(
        {
          order_id: params.orderId,
          portfolio_id: params.portfolioId,
        },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }

  // Calculate Position Size
  async calculatePositionSize(params: {
    price: number;
    riskPercent: number;
    stopLoss: number;
    capital: number;
  }): Promise<any> {
    return new Promise((resolve, reject) => {
      this.client.CalculatePositionSize(
        {
          price: params.price,
          risk_percent: params.riskPercent,
          stop_loss: params.stopLoss,
          capital: params.capital,
        },
        (error: any, response: any) => {
          if (error) reject(error);
          else resolve(response);
        },
      );
    });
  }
}
