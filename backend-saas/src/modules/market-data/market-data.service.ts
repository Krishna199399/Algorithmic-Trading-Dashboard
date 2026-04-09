import { Injectable, Inject, Logger } from '@nestjs/common';
import { MarketDataGateway } from '../websocket/websocket.gateway';
import { MarketDataProvider, OHLCV } from './providers/market-data-provider.interface';

export interface MarketDataPoint {
  symbol: string;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
  timestamp: Date;
}

// In-memory tick store (keyed on symbol → last tick)
const tickStore = new Map<string, MarketDataPoint>();
// Per-symbol open price (needed to compute change %)
const openPriceStore = new Map<string, number>();

@Injectable()
export class MarketDataService {
  private readonly logger = new Logger(MarketDataService.name);
  private subscribedSymbols: Set<string> = new Set();

  constructor(
    private websocketGateway: MarketDataGateway,
    @Inject('MARKET_DATA_PROVIDER') private marketDataProvider: MarketDataProvider,
  ) {
    this.logger.log('Market Data Service initialized with provider: ' + marketDataProvider.constructor.name);
  }

  // ─── Subscribe ────────────────────────────────────────────────────

  subscribe(symbol: string) {
    const sym = symbol.toUpperCase();
    if (this.subscribedSymbols.has(sym)) return; // already subscribed
    this.subscribedSymbols.add(sym);

    // Capture day-open price on first subscription
    this.marketDataProvider.getLatestCandle(sym).then(c => {
      openPriceStore.set(sym, c.open);
    }).catch(() => { });

    this.marketDataProvider.subscribeToLiveData(sym, (ohlcv: OHLCV) => {
      const tick = this.buildTick(sym, ohlcv);
      tickStore.set(sym, tick);

      // Push to all WebSocket clients subscribed to this symbol
      this.websocketGateway.pushTick(sym, {
        price: tick.price,
        open: tick.open,
        high: tick.high,
        low: tick.low,
        close: tick.close,
        volume: tick.volume,
        change: tick.change,
        changePercent: tick.changePercent,
        timestamp: tick.timestamp.toISOString(),
      });
    });

    this.logger.log(`✅ Subscribed to ${sym}`);
  }

  // ─── Unsubscribe ──────────────────────────────────────────────────

  unsubscribe(symbol: string) {
    const sym = symbol.toUpperCase();
    this.subscribedSymbols.delete(sym);
    this.marketDataProvider.unsubscribe?.(sym);
    this.logger.log(`❌ Unsubscribed from ${sym}`);
  }

  // ─── Queries ──────────────────────────────────────────────────────

  async getCurrentPrice(symbol: string): Promise<number> {
    const sym = symbol.toUpperCase();
    const cached = tickStore.get(sym);
    if (cached) return cached.price;
    return this.marketDataProvider.getRealTimePrice(sym);
  }

  async getMarketData(symbol: string): Promise<MarketDataPoint> {
    const sym = symbol.toUpperCase();
    const cached = tickStore.get(sym);
    if (cached) return cached;

    const candle = await this.marketDataProvider.getLatestCandle(sym);
    const tick = this.buildTick(sym, candle);
    tickStore.set(sym, tick);
    return tick;
  }

  async getHistoricalData(
    symbol: string,
    startDate: Date,
    endDate: Date,
    interval: '1m' | '5m' | '15m' | '1h' | '1d' = '1d',
  ): Promise<MarketDataPoint[]> {
    const ohlcvData = await this.marketDataProvider.getHistoricalData(
      symbol, startDate, endDate, interval,
    );
    return ohlcvData.map(candle => this.buildTick(symbol.toUpperCase(), candle));
  }

  async getOHLCVData(
    symbol: string,
    startDate: Date,
    endDate: Date,
    interval: string = '1d',
  ): Promise<OHLCV[]> {
    return this.marketDataProvider.getHistoricalData(symbol, startDate, endDate, interval);
  }

  // ─── Helpers ──────────────────────────────────────────────────────

  private buildTick(symbol: string, ohlcv: OHLCV): MarketDataPoint {
    const open = openPriceStore.get(symbol) ?? ohlcv.open;
    const change = ohlcv.close - open;
    const changePercent = open !== 0 ? (change / open) * 100 : 0;

    return {
      symbol,
      price: ohlcv.close,
      open: ohlcv.open,
      high: ohlcv.high,
      low: ohlcv.low,
      close: ohlcv.close,
      volume: ohlcv.volume,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      timestamp: new Date(ohlcv.timestamp),
    };
  }

  onModuleDestroy() {
    this.subscribedSymbols.forEach(sym => {
      this.marketDataProvider.unsubscribe?.(sym);
    });
  }
}

