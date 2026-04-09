import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MarketDataService } from './market-data.service';

// Instruments catalogue for search
const INSTRUMENTS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', exchange: 'NSE', type: 'EQ' },
  { symbol: 'TCS', name: 'Tata Consultancy Services', exchange: 'NSE', type: 'EQ' },
  { symbol: 'INFY', name: 'Infosys Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'SBIN', name: 'State Bank of India', exchange: 'NSE', type: 'EQ' },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', exchange: 'NSE', type: 'EQ' },
  { symbol: 'ITC', name: 'ITC Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank', exchange: 'NSE', type: 'EQ' },
  { symbol: 'LT', name: 'Larsen & Toubro', exchange: 'NSE', type: 'EQ' },
  { symbol: 'WIPRO', name: 'Wipro Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'AXISBANK', name: 'Axis Bank Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India', exchange: 'NSE', type: 'EQ' },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical', exchange: 'NSE', type: 'EQ' },
  { symbol: 'TATAMOTORS', name: 'Tata Motors Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'HINDUNILVR', name: 'Hindustan Unilever', exchange: 'NSE', type: 'EQ' },
  { symbol: 'TITAN', name: 'Titan Company', exchange: 'NSE', type: 'EQ' },
  { symbol: 'ASIANPAINT', name: 'Asian Paints Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'M&M', name: 'Mahindra & Mahindra', exchange: 'NSE', type: 'EQ' },
  { symbol: 'NTPC', name: 'NTPC Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'ONGC', name: 'Oil & Natural Gas Corporation', exchange: 'NSE', type: 'EQ' },
  { symbol: 'POWERGRID', name: 'Power Grid Corporation', exchange: 'NSE', type: 'EQ' },
  { symbol: 'TATASTEEL', name: 'Tata Steel Limited', exchange: 'NSE', type: 'EQ' },
  { symbol: 'HCLTECH', name: 'HCL Technologies', exchange: 'NSE', type: 'EQ' },
  { symbol: 'IRCTC', name: 'Indian Railway Catering', exchange: 'NSE', type: 'EQ' },
  { symbol: 'DMART', name: 'Avenue Supermarts (DMart)', exchange: 'NSE', type: 'EQ' },
  // Indices
  { symbol: 'NIFTY', name: 'NIFTY 50 Index', exchange: 'NSE', type: 'INDEX' },
  { symbol: 'BANKNIFTY', name: 'NIFTY Bank Index', exchange: 'NSE', type: 'INDEX' },
  { symbol: 'FINNIFTY', name: 'NIFTY Financial Services', exchange: 'NSE', type: 'INDEX' },
  { symbol: 'SENSEX', name: 'BSE SENSEX', exchange: 'BSE', type: 'INDEX' },
];

@Controller('market-data')
@UseGuards(JwtAuthGuard)
export class MarketDataController {
  constructor(private marketDataService: MarketDataService) { }

  /**
   * GET /market-data/quote?symbol=RELIANCE
   * Returns current LTP, OHLC, change, volume
   */
  @Get('quote')
  async getQuote(@Query('symbol') symbol: string) {
    if (!symbol) return { success: false, error: 'symbol is required' };
    this.marketDataService.subscribe(symbol); // auto-subscribe for live updates
    const data = await this.marketDataService.getMarketData(symbol);
    return { success: true, data };
  }

  /**
   * GET /market-data/candles?symbol=RELIANCE&interval=5m&from=2026-01-01&to=2026-02-01
   * Returns OHLCV array in TradingView Lightweight Charts format (time in Unix seconds)
   */
  @Get('candles')
  async getCandles(
    @Query('symbol') symbol: string,
    @Query('interval') interval: string = '1d',
    @Query('from') from: string,
    @Query('to') to: string,
  ) {
    if (!symbol) return { success: false, error: 'symbol is required' };
    const fromDate = from ? new Date(from) : new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    const toDate = to ? new Date(to) : new Date();

    const raw = await this.marketDataService.getOHLCVData(symbol, fromDate, toDate, interval);

    const data = raw.map(c => ({
      time: Math.floor(c.timestamp / 1000), // Unix seconds for TradingView
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      volume: c.volume,
    }));

    return { success: true, symbol: symbol.toUpperCase(), interval, count: data.length, data };
  }

  /**
   * GET /market-data/search?q=NIFTY
   * Returns matching instruments from the catalogue
   */
  @Get('search')
  async searchInstruments(@Query('q') query: string) {
    if (!query) return { success: true, data: [] };
    const q = query.toUpperCase();
    const results = INSTRUMENTS.filter(
      inst => inst.symbol.includes(q) || inst.name.toUpperCase().includes(q)
    ).slice(0, 10);
    return { success: true, data: results };
  }

  /**
   * POST /market-data/watchlist  { symbols: ['RELIANCE', 'TCS'] }
   * Subscribe to multiple symbols and return their current quotes
   */
  @Post('watchlist')
  async getWatchlist(@Body() body: { symbols: string[] }) {
    const { symbols = [] } = body;
    const quotes = await Promise.all(
      symbols.map(async sym => {
        this.marketDataService.subscribe(sym);
        return this.marketDataService.getMarketData(sym);
      })
    );
    return { success: true, data: quotes };
  }

  /**
   * GET /market-data/indices
   * NIFTY, BANKNIFTY, SENSEX, FINNIFTY with live prices
   */
  @Get('indices')
  async getIndices() {
    const indices = ['NIFTY', 'BANKNIFTY', 'SENSEX', 'FINNIFTY'];
    const data = await Promise.all(
      indices.map(async sym => {
        this.marketDataService.subscribe(sym);
        return this.marketDataService.getMarketData(sym);
      })
    );
    return { success: true, data };
  }

  // ── Legacy endpoints (kept for backwards compatibility) ──────────

  @Get('current')
  async getCurrentPrice(@Query('symbol') symbol: string) {
    const price = await this.marketDataService.getCurrentPrice(symbol);
    return { success: true, data: { symbol, price } };
  }

  @Get('historical')
  async getHistoricalData(
    @Query('symbol') symbol: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('interval') interval: '1m' | '5m' | '15m' | '1h' | '1d' = '1d',
  ) {
    const data = await this.marketDataService.getHistoricalData(
      symbol, new Date(startDate), new Date(endDate), interval,
    );
    return { success: true, data };
  }

  @Get('subscribe')
  async subscribeSymbol(@Query('symbol') symbol: string) {
    this.marketDataService.subscribe(symbol);
    return { success: true, message: `Subscribed to ${symbol}` };
  }

  @Get('unsubscribe')
  async unsubscribeSymbol(@Query('symbol') symbol: string) {
    this.marketDataService.unsubscribe(symbol);
    return { success: true, message: `Unsubscribed from ${symbol}` };
  }
}
