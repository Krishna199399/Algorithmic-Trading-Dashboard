import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './database/prisma.module';
import { GrpcModule } from './grpc/grpc.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { StrategiesModule } from './modules/strategies/strategies.module';
import { BacktestingModule } from './modules/backtesting/backtesting.module';
import { PortfoliosModule } from './modules/portfolios/portfolios.module';
import { OrdersModule } from './modules/orders/orders.module';
import { TradesModule } from './modules/trades/trades.module';
import { PositionsModule } from './modules/positions/positions.module';
import { WebSocketModule } from './modules/websocket/websocket.module';
import { MarketDataModule } from './modules/market-data/market-data.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { PaperTradingModule } from './modules/paper-trading/paper-trading.module';
import { AdminModule } from './modules/admin/admin.module';
import { LiveTradingModule } from './modules/live-trading/live-trading.module';
import { BrokerModule } from './modules/broker/broker.module';
import { StrategyDeploymentModule } from './modules/strategy-deployment/strategy-deployment.module';
import { AdvancedOrdersModule } from './modules/advanced-orders/advanced-orders.module';
import { SubscriptionModule } from './modules/subscription/subscription.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    PrismaModule,
    GrpcModule,
    AuthModule,
    UsersModule,
    StrategiesModule,
    BacktestingModule,
    PortfoliosModule,
    OrdersModule,
    TradesModule,
    PositionsModule,
    WebSocketModule,
    MarketDataModule,
    AlertsModule,
    NotificationsModule,
    DashboardModule,
    PaperTradingModule,
    AdminModule,
    LiveTradingModule,
    BrokerModule,
    StrategyDeploymentModule,
    AdvancedOrdersModule,
    SubscriptionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
