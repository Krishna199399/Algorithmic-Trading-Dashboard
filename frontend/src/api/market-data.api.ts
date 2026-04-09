import apiClient from './client';

/**
 * Market Data API — connects to backend-saas market data endpoints
 * Works with both mock provider and real Zerodha/Dhan API
 */

export interface CandleData {
    time: number;   // Unix seconds
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface QuoteData {
    symbol: string;
    price: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    change: number;
    changePercent: number;
    timestamp: string;
}

export interface InstrumentInfo {
    symbol: string;
    name: string;
    exchange: string;
    type: string;
}

// ─── Candle / Chart Data ─────────────────────────────────────────

export const getCandles = async (
    symbol: string,
    interval: string = '1d',
    from?: string,
    to?: string,
): Promise<CandleData[]> => {
    const params: Record<string, string> = { symbol, interval };
    if (from) params.from = from;
    if (to) params.to = to;
    const res: any = await apiClient.get('/market-data/candles', { params });
    return res.data || [];
};

// ─── Quote / LTP ─────────────────────────────────────────────────

export const getQuote = async (symbol: string): Promise<QuoteData> => {
    const res: any = await apiClient.get('/market-data/quote', { params: { symbol } });
    return res.data;
};

// ─── Search Instruments ──────────────────────────────────────────

export const searchInstruments = async (query: string): Promise<InstrumentInfo[]> => {
    const res: any = await apiClient.get('/market-data/search', { params: { q: query } });
    return res.data || [];
};

// ─── Watchlist (multi-symbol quotes) ─────────────────────────────

export const getWatchlistQuotes = async (symbols: string[]): Promise<QuoteData[]> => {
    const res: any = await apiClient.post('/market-data/watchlist', { symbols });
    return res.data || [];
};

// ─── Indices (NIFTY, BANKNIFTY, SENSEX) ──────────────────────────

export const getIndices = async (): Promise<QuoteData[]> => {
    const res: any = await apiClient.get('/market-data/indices');
    return res.data || [];
};
