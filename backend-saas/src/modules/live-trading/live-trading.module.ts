import { Module } from '@nestjs/common';
import { LiveTradingController } from './live-trading.controller';
import { LiveTradingService } from './live-trading.service';
import { PrismaModule } from '../../database/prisma.module';
import { MarketDataModule } from '../market-data/market-data.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [PrismaModule, MarketDataModule, WebSocketModule],
  controllers: [LiveTradingController],
  providers: [LiveTradingService],
  exports: [LiveTradingService],
})
export class LiveTradingModule { }
