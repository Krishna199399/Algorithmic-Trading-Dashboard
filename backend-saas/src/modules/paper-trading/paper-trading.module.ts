import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PaperTradingService } from './paper-trading.service';
import { PaperTradingController } from './paper-trading.controller';
import { PrismaModule } from '../../database/prisma.module';
import { MarketDataModule } from '../market-data/market-data.module';

@Module({
  imports: [
    PrismaModule,
    MarketDataModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [PaperTradingController],
  providers: [PaperTradingService],
  exports: [PaperTradingService],
})
export class PaperTradingModule {}
