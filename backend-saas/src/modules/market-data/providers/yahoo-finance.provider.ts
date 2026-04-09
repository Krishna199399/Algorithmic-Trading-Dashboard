import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { MarketDataProvider, OHLCV } from './market-data-provider.interface';

@Injectable()
export class YahooFinanceProvider implements MarketDataProvider {
  private readonly logger = new Logger(YahooFinanceProvider.name);
  private readonly baseUrl = 'https://query1.finance.yahoo.com/v8/finance';
  private readonly cache = new Map<string, { data: any; timestamp: number }>();
  private readonly cacheTTL = 60000; // 1 minute cache for prices
  private readonly historicalCacheTTL = 3600000; // 1 hour cache for historical data

  // Map Indian symbols to Yahoo Finance format
  private mapSymbol(symbol: string): string {
    const upperSymbol = symbol.toUpperCase();
    
    // Indian stocks need .NS suffix (NSE) or .BO (BSE)
    const indianStocks = [
      'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK',
      'SBIN', 'ITC', 'BHARTIARTL', 'HINDUNILVR', 'LT',
      'KOTAKBANK', 'AXISBANK', 'WIPRO', 'MARUTI', 'BAJFINANCE',
      'ASIANPAINT', 'TITAN', 'NESTLEIND', 'ULTRACEMCO', 'POWERGRID'
    ];

    if (indianStocks.includes(upperSymbol)) {
      return `${upperSymbol}.NS`; // NSE suffix
    }

    // Indices
    if (upperSymbol === 'NIFTY' || upperSymbol === 'NIFTY50') {
      return '^NSEI';
    }
    if (upperSymbol === 'BANKNIFTY') {
      return '^NSEBANK';
    }

    return upperSymbol;
  }

  /**
   * Get real-time price for a symbol
   */
  async getRealTimePrice(symbol: string): Promise<number> {
    const yahooSymbol = this.mapSymbol(symbol);
    
    // Check cache
    const cached = this.cache.get(`price_${yahooSymbol}`);
    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      this.logger.debug(`Cache hit for ${symbol}`);
      return cached.data;
    }

    try {
      const url = `${this.baseUrl}/chart/${yahooSymbol}?interval=1m&range=1d`;
      
      this.logger.debug(`Fetching real-time price for ${symbol} (${yahooSymbol})`);
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 5000,
      });

      const quote = response.data?.chart?.result?.[0]?.meta;
      
      if (!quote || !quote.regularMarketPrice) {
        this.logger.error(`No price data available for ${symbol} (${yahooSymbol})`);
        throw new Error(`Unable to fetch price for ${symbol}. Symbol may be invalid or market may be closed.`);
      }

      const price = quote.regularMarketPrice;
      
      // Cache the result
      this.cache.set(`price_${yahooSymbol}`, {
        data: price,
        timestamp: Date.now(),
      });

      this.logger.log(`Fetched price for ${symbol}: ₹${price.toFixed(2)}`);
      return price;
      
    } catch (error) {
      if (error.response?.status === 404) {
        this.logger.error(`Symbol not found: ${symbol} (${yahooSymbol})`);
        throw new Error(`Symbol '${symbol}' not found. Please check the symbol name.`);
      }
      
      this.logger.error(`Failed to fetch price for ${symbol}:`, error.message);
      throw new Error(`Unable to fetch real-time price for ${symbol}. Please try again later.`);
    }
  }

  /**
   * Get historical OHLCV data
   */
  async getHistoricalData(
    symbol: string,
    from: Date,
    to: Date,
    interval: string = '1d',
  ): Promise<OHLCV[]> {
    const yahooSymbol = this.mapSymbol(symbol);
    
    // Check cache
    const cacheKey = `hist_${yahooSymbol}_${from.getTime()}_${to.getTime()}_${interval}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.historicalCacheTTL) {
      this.logger.debug(`Cache hit for historical data: ${symbol}`);
      return cached.data;
    }

    try {
      // Convert interval to Yahoo format
      const yahooInterval = this.convertInterval(interval);
      
      const period1 = Math.floor(from.getTime() / 1000);
      const period2 = Math.floor(to.getTime() / 1000);

      const url = `${this.baseUrl}/chart/${yahooSymbol}?period1=${period1}&period2=${period2}&interval=${yahooInterval}`;
      
      this.logger.log(`Fetching historical data for ${symbol} from ${from.toISOString().split('T')[0]} to ${to.toISOString().split('T')[0]}`);

      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const result = response.data?.chart?.result?.[0];
      
      if (!result || !result.timestamp || result.timestamp.length === 0) {
        this.logger.error(`No historical data available for ${symbol} (${yahooSymbol})`);
        throw new Error(`No historical data available for ${symbol}. The symbol may be invalid or data may not be available for the selected date range.`);
      }

      const timestamps = result.timestamp;
      const quotes = result.indicators?.quote?.[0];

      if (!quotes) {
        this.logger.error(`No quote data available for ${symbol}`);
        throw new Error(`No quote data available for ${symbol}.`);
      }

      // Map and filter data
      const data: OHLCV[] = timestamps
        .map((timestamp: number, index: number) => ({
          timestamp: timestamp * 1000, // Convert to milliseconds
          open: quotes.open[index],
          high: quotes.high[index],
          low: quotes.low[index],
          close: quotes.close[index],
          volume: quotes.volume[index],
        }))
        .filter((candle: OHLCV) => 
          // Filter out invalid data (null, undefined, or zero values)
          candle.open != null && candle.open > 0 &&
          candle.high != null && candle.high > 0 &&
          candle.low != null && candle.low > 0 &&
          candle.close != null && candle.close > 0 &&
          candle.volume != null && candle.volume >= 0
        );

      if (data.length === 0) {
        this.logger.error(`No valid historical data for ${symbol} after filtering`);
        throw new Error(`No valid historical data available for ${symbol}.`);
      }

      this.logger.log(`Successfully fetched ${data.length} candles for ${symbol}`);

      // Cache the result
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now(),
      });

      return data;
      
    } catch (error) {
      if (error.response?.status === 404) {
        this.logger.error(`Symbol not found: ${symbol} (${yahooSymbol})`);
        throw new Error(`Symbol '${symbol}' not found. Please check the symbol name.`);
      }
      
      if (error.message.includes('No historical data') || error.message.includes('No valid historical data')) {
        throw error; // Re-throw our custom errors
      }
      
      this.logger.error(`Failed to fetch historical data for ${symbol}:`, error.message);
      throw new Error(`Unable to fetch historical data for ${symbol}. Please try again later.`);
    }
  }

  /**
   * Get latest candle for a symbol
   */
  async getLatestCandle(symbol: string, interval: string = '1d'): Promise<OHLCV> {
    try {
      const price = await this.getRealTimePrice(symbol);
      const now = Date.now();

      // Get recent data to calculate OHLC
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000); // Last 7 days
      
      const historicalData = await this.getHistoricalData(symbol, startDate, endDate, interval);
      
      if (historicalData.length > 0) {
        const latest = historicalData[historicalData.length - 1];
        
        // Return latest candle with current price as close
        return {
          timestamp: now,
          open: latest.open,
          high: Math.max(latest.high, price),
          low: Math.min(latest.low, price),
          close: price,
          volume: latest.volume,
        };
      }

      // If no historical data, create a simple candle
      return {
        timestamp: now,
        open: price,
        high: price * 1.001,
        low: price * 0.999,
        close: price,
        volume: 0,
      };
      
    } catch (error) {
      this.logger.error(`Failed to fetch latest candle for ${symbol}:`, error.message);
      throw error;
    }
  }

  /**
   * Subscribe to live data (polling implementation)
   */
  subscribeToLiveData(symbol: string, callback: (data: OHLCV) => void): void {
    // Poll every 5 seconds for real-time updates
    const interval = setInterval(async () => {
      try {
        const candle = await this.getLatestCandle(symbol);
        callback(candle);
      } catch (error) {
        this.logger.error(`Error in live data subscription for ${symbol}:`, error.message);
        // Don't stop the subscription on error, just log it
      }
    }, 5000);

    // Store interval for cleanup
    (this as any)[`subscription_${symbol}`] = interval;
    this.logger.log(`Subscribed to live data for ${symbol}`);
  }

  /**
   * Unsubscribe from live data
   */
  unsubscribe(symbol: string): void {
    const interval = (this as any)[`subscription_${symbol}`];
    if (interval) {
      clearInterval(interval);
      delete (this as any)[`subscription_${symbol}`];
      this.logger.log(`Unsubscribed from ${symbol}`);
    }
  }

  /**
   * Convert interval to Yahoo Finance format
   */
  private convertInterval(interval: string): string {
    const intervalMap: Record<string, string> = {
      '1m': '1m',
      '5m': '5m',
      '15m': '15m',
      '30m': '30m',
      '1h': '1h',
      '1d': '1d',
      '1w': '1wk',
      '1mo': '1mo',
    };

    return intervalMap[interval] || '1d';
  }
}
