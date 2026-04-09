export interface OHLCV {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketDataProvider {
  getRealTimePrice(symbol: string): Promise<number>;
  getHistoricalData(
    symbol: string,
    from: Date,
    to: Date,
    interval?: string,
  ): Promise<OHLCV[]>;
  getLatestCandle(symbol: string, interval?: string): Promise<OHLCV>;
  subscribeToLiveData?(symbol: string, callback: (data: OHLCV) => void): void;
  unsubscribe?(symbol: string): void;
}
