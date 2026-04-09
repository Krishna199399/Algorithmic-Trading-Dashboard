import { Module } from '@nestjs/common';
import { MarketDataService } from './market-data.service';
import { MarketDataController } from './market-data.controller';
import { WebSocketModule } from '../websocket/websocket.module';
import { IndianMarketMockProvider } from './providers/indian-market-mock.provider';
// import { ZerodhaMarketDataProvider } from './providers/zerodha-market-data.provider'; // ← SWAP HERE when API key ready

@Module({
  imports: [WebSocketModule],
  controllers: [MarketDataController],
  providers: [
    MarketDataService,
    IndianMarketMockProvider,
    {
      provide: 'MARKET_DATA_PROVIDER',
      useExisting: IndianMarketMockProvider,
      // useExisting: ZerodhaMarketDataProvider, // ← UNCOMMENT to switch to real data
    },
  ],
  exports: [MarketDataService],
})
export class MarketDataModule { }
