import { Injectable, Logger } from '@nestjs/common';
import { MarketDataProvider, OHLCV } from './market-data-provider.interface';

/**
 * REALISTIC INDIAN MARKET MOCK PROVIDER
 * ======================================
 * Simulates real NSE market data using Geometric Brownian Motion.
 * Uses real base prices for top Indian stocks & indices.
 * Generates proper OHLCV candles with realistic intraday patterns.
 *
 * TO SWITCH TO REAL DATA:
 *   In market-data.module.ts, replace:
 *     { provide: 'MARKET_DATA_PROVIDER', useClass: IndianMarketMockProvider }
 *   with:
 *     { provide: 'MARKET_DATA_PROVIDER', useClass: ZerodhaMarketDataProvider }
 */
@Injectable()
export class IndianMarketMockProvider implements MarketDataProvider {
    private readonly logger = new Logger(IndianMarketMockProvider.name);
    private currentPrices: Map<string, number> = new Map();
    private subscriptionIntervals: Map<string, NodeJS.Timeout> = new Map();

    // Real NSE prices (as of Feb 2026 approximate)
    private readonly BASE_PRICES: Record<string, number> = {
        // Indices
        'NIFTY': 22485,
        'NIFTY50': 22485,
        'BANKNIFTY': 48120,
        'SENSEX': 74200,
        'NIFTYMIDCAP': 12350,
        'FINNIFTY': 21890,

        // Large Cap Stocks
        'RELIANCE': 2918,
        'TCS': 3845,
        'INFY': 1789,
        'HDFCBANK': 1542,
        'ICICIBANK': 1089,
        'HINDUNILVR': 2245,
        'SBIN': 762,
        'BHARTIARTL': 1456,
        'ITC': 418,
        'KOTAKBANK': 1872,
        'LT': 3580,
        'AXISBANK': 1102,
        'MARUTI': 12450,
        'BAJFINANCE': 6890,
        'WIPRO': 524,
        'SUNPHARMA': 1678,
        'TECHM': 1345,
        'ULTRACEMCO': 10250,
        'TITAN': 3245,
        'ASIANPAINT': 2890,
        'POWERGRID': 312,
        'NTPC': 378,
        'ONGC': 268,
        'NESTLEIND': 2380,
        'HCLTECH': 1542,
        'JSWSTEEL': 892,
        'TATAMOTORS': 978,
        'TATASTEEL': 164,
        'M&M': 2102,
        'ADANIPORTS': 1289,

        // Mid Cap Popular
        'PIDILITIND': 2890,
        'DABUR': 512,
        'HAVELLS': 1580,
        'MUTHOOTFIN': 1890,
        'IRCTC': 845,
        'DMART': 4250,
        'POLYCAB': 6100,
    };

    // Volatility per symbol (annualized)
    private readonly VOLATILITY: Record<string, number> = {
        'NIFTY': 0.12, 'NIFTY50': 0.12, 'BANKNIFTY': 0.18,
        'RELIANCE': 0.22, 'TCS': 0.18, 'INFY': 0.20,
        'HDFCBANK': 0.20, 'ICICIBANK': 0.25, 'SBIN': 0.30,
        'TATAMOTORS': 0.35, 'TATASTEEL': 0.38, 'BAJFINANCE': 0.28,
        'MARUTI': 0.22, 'SUNPHARMA': 0.24,
    };

    constructor() {
        // Initialize current prices from base prices
        Object.entries(this.BASE_PRICES).forEach(([symbol, price]) => {
            // Add slight randomization so price doesn't look frozen
            const variation = 1 + (Math.random() - 0.5) * 0.02;
            this.currentPrices.set(symbol, parseFloat((price * variation).toFixed(2)));
        });
        this.logger.log('🟡 IndianMarketMockProvider initialized — using simulated market data');
        this.logger.log('💡 To use real data: replace with ZerodhaMarketDataProvider in market-data.module.ts');
    }

    async getRealTimePrice(symbol: string): Promise<number> {
        const upper = symbol.toUpperCase();
        const price = this.currentPrices.get(upper) ?? this.BASE_PRICES[upper] ?? 1000;
        return price;
    }

    async getLatestCandle(symbol: string, interval: string = '1d'): Promise<OHLCV> {
        const close = await this.getRealTimePrice(symbol);
        const volatility = this.getVolatility(symbol, interval);
        const open = close * (1 + (Math.random() - 0.5) * volatility * 0.5);
        const high = Math.max(open, close) * (1 + Math.random() * volatility * 0.3);
        const low = Math.min(open, close) * (1 - Math.random() * volatility * 0.3);
        const volume = this.generateVolume(symbol);

        return {
            timestamp: Date.now(),
            open: parseFloat(open.toFixed(2)),
            high: parseFloat(high.toFixed(2)),
            low: parseFloat(low.toFixed(2)),
            close: parseFloat(close.toFixed(2)),
            volume,
        };
    }

    async getHistoricalData(
        symbol: string,
        from: Date,
        to: Date,
        interval: string = '1d',
    ): Promise<OHLCV[]> {
        const upper = symbol.toUpperCase();
        const basePrice = this.BASE_PRICES[upper] ?? 1000;
        const candles = this.generateHistoricalCandles(basePrice, from, to, interval, upper);
        this.logger.log(`Generated ${candles.length} historical candles for ${symbol} [${interval}]`);
        return candles;
    }

    subscribeToLiveData(symbol: string, callback: (data: OHLCV) => void): void {
        const upper = symbol.toUpperCase();
        // Clear any existing subscription
        this.unsubscribe(upper);

        const tickInterval = 1000; // 1 second ticks
        const timer = setInterval(async () => {
            try {
                // Check if within market hours (9:15 AM - 3:30 PM IST on weekdays)
                const isMarketOpen = this.isMarketOpen();

                if (isMarketOpen) {
                    const newPrice = this.simulateTick(upper);
                    const candle = await this.buildTickCandle(upper, newPrice);
                    callback(candle);
                }
            } catch (e) {
                this.logger.error(`Tick error for ${upper}: ${e.message}`);
            }
        }, tickInterval);

        this.subscriptionIntervals.set(upper, timer);
        this.logger.log(`📡 Subscribed to simulated live data for ${upper}`);
    }

    unsubscribe(symbol: string): void {
        const upper = symbol.toUpperCase();
        const timer = this.subscriptionIntervals.get(upper);
        if (timer) {
            clearInterval(timer);
            this.subscriptionIntervals.delete(upper);
        }
    }

    // ──────────────────────────────────────────────
    // PRIVATE HELPERS
    // ──────────────────────────────────────────────

    /**
     * Simulate realistic price tick using Geometric Brownian Motion
     * Each tick: price = prev * exp((drift - σ²/2)dt + σ√dt * Z)
     */
    private simulateTick(symbol: string): number {
        const current = this.currentPrices.get(symbol) ?? this.BASE_PRICES[symbol] ?? 1000;
        const annualizedVol = (this.VOLATILITY[symbol] ?? 0.22);

        // Convert to per-second volatility
        const dt = 1 / (252 * 6.5 * 3600); // 1 second fraction of trading year
        const drift = 0.00008; // slight upward drift
        const sigma = annualizedVol;

        // Box-Muller transform for normal random number
        const u1 = Math.random();
        const u2 = Math.random();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

        const priceFactor = Math.exp((drift - (sigma * sigma) / 2) * dt + sigma * Math.sqrt(dt) * z);
        const newPrice = parseFloat((current * priceFactor).toFixed(2));

        this.currentPrices.set(symbol, newPrice);
        return newPrice;
    }

    private async buildTickCandle(symbol: string, close: number): Promise<OHLCV> {
        const vol = this.getVolatility(symbol, '1m');
        const open = this.currentPrices.get(symbol + '_open') ?? close;
        const high = Math.max(open, close) * (1 + Math.random() * vol * 0.1);
        const low = Math.min(open, close) * (1 - Math.random() * vol * 0.1);

        return {
            timestamp: Date.now(),
            open: parseFloat(open.toFixed(2)),
            high: parseFloat(high.toFixed(2)),
            low: parseFloat(low.toFixed(2)),
            close: parseFloat(close.toFixed(2)),
            volume: Math.floor(Math.random() * 50000) + 10000,
        };
    }

    /**
     * Generates realistic historical candles using random walk
     */
    private generateHistoricalCandles(
        basePrice: number,
        from: Date,
        to: Date,
        interval: string,
        symbol: string,
    ): OHLCV[] {
        const candles: OHLCV[] = [];
        const intervalMs = this.intervalToMs(interval);
        if (intervalMs === 0) return [];

        const volatilityPerCandle = this.getCandleVolatility(symbol, interval);
        let price = basePrice * (1 - 0.15 + Math.random() * 0.1); // start slightly lower

        let current = new Date(from.getTime());
        const end = new Date(to.getTime());

        while (current <= end) {
            if (!this.isDateTradingDay(current)) {
                current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
                continue;
            }

            // Intraday intervals: only between 9:15 and 15:30 IST
            if (intervalMs < 24 * 60 * 60 * 1000) {
                const hours = current.getUTCHours() + 5; // IST = UTC+5:30
                const mins = current.getUTCMinutes() + 30;
                const totalMins = (hours % 24) * 60 + mins;
                if (totalMins < 9 * 60 + 15 || totalMins > 15 * 60 + 30) {
                    current = new Date(current.getTime() + intervalMs);
                    continue;
                }
            }

            // Generate OHLCV using GBM
            const open = price;
            const closeMove = (Math.random() - 0.48) * volatilityPerCandle; // slight upward bias
            const close = parseFloat((open * (1 + closeMove)).toFixed(2));
            const wickRange = volatilityPerCandle * Math.random() * 0.5;
            const high = parseFloat((Math.max(open, close) * (1 + wickRange)).toFixed(2));
            const low = parseFloat((Math.min(open, close) * (1 - wickRange)).toFixed(2));
            const volume = this.generateVolume(symbol);

            candles.push({
                timestamp: current.getTime(),
                open: parseFloat(open.toFixed(2)),
                high,
                low,
                close,
                volume,
            });

            price = close;
            current = new Date(current.getTime() + intervalMs);
        }

        return candles;
    }

    private getVolatility(symbol: string, interval: string): number {
        const annualized = this.VOLATILITY[symbol.toUpperCase()] ?? 0.22;
        const tradingDaysPerYear = 252;
        const tradingHoursPerDay = 6.5;

        switch (interval) {
            case '1m': return annualized / Math.sqrt(tradingDaysPerYear * tradingHoursPerDay * 60);
            case '5m': return annualized / Math.sqrt(tradingDaysPerYear * tradingHoursPerDay * 12);
            case '15m': return annualized / Math.sqrt(tradingDaysPerYear * tradingHoursPerDay * 4);
            case '1h': return annualized / Math.sqrt(tradingDaysPerYear * tradingHoursPerDay);
            case '1d': return annualized / Math.sqrt(tradingDaysPerYear);
            case '1w': return annualized / Math.sqrt(52);
            default: return annualized / Math.sqrt(tradingDaysPerYear);
        }
    }

    private getCandleVolatility(symbol: string, interval: string): number {
        return this.getVolatility(symbol, interval) * 2; // slightly wider for historical
    }

    private intervalToMs(interval: string): number {
        const map: Record<string, number> = {
            '1m': 60 * 1000,
            '5m': 5 * 60 * 1000,
            '15m': 15 * 60 * 1000,
            '30m': 30 * 60 * 1000,
            '1h': 60 * 60 * 1000,
            '1d': 24 * 60 * 60 * 1000,
            '1w': 7 * 24 * 60 * 60 * 1000,
        };
        return map[interval] ?? 24 * 60 * 60 * 1000;
    }

    private generateVolume(symbol: string): number {
        const baseVolumes: Record<string, number> = {
            'RELIANCE': 8000000, 'TCS': 2000000, 'INFY': 5000000,
            'HDFCBANK': 12000000, 'ICICIBANK': 10000000, 'SBIN': 25000000,
            'NIFTY': 0, 'BANKNIFTY': 0, 'SENSEX': 0,
        };
        const base = baseVolumes[symbol.toUpperCase()] ?? 3000000;
        const variation = 0.3 + Math.random() * 1.4; // 30% to 170% of base
        return Math.floor(base * variation);
    }

    private isMarketOpen(): boolean {
        const now = new Date();
        const day = now.getUTCDay();
        // Monday(1) to Friday(5)
        if (day === 0 || day === 6) return false;

        // IST = UTC + 5:30
        const istHour = (now.getUTCHours() + 5) % 24;
        const istMinute = (now.getUTCMinutes() + 30) % 60;
        const istTotal = istHour * 60 + istMinute;

        return istTotal >= 9 * 60 + 15 && istTotal <= 15 * 60 + 30;
    }

    private isDateTradingDay(date: Date): boolean {
        const day = date.getUTCDay();
        return day !== 0 && day !== 6; // Skip weekends
    }
}
