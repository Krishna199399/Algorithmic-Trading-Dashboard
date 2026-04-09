import apiClient from './client';

export interface Trade {
  id: string;
  portfolioId: string;
  strategyId?: string;
  orderId: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  commission: number;
  executedAt: string;
  portfolio?: { name: string };
  strategy?: { name: string };
}

export interface TradeStatistics {
  totalTrades: number;
  buyTrades: number;
  sellTrades: number;
  totalVolume: number;
  totalCommission: number;
  avgTradeSize: number;
}

export const tradesApi = {
  getAll: async (filters?: { portfolioId?: string; strategyId?: string; symbol?: string }) => {
    return await apiClient.get('/trades', { params: filters });
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/trades/${id}`);
  },

  getStatistics: async (portfolioId?: string) => {
    const params = portfolioId ? { portfolioId } : {};
    return await apiClient.get('/trades/statistics', { params });
  },

  getBySymbol: async (portfolioId?: string) => {
    const params = portfolioId ? { portfolioId } : {};
    return await apiClient.get('/trades/by-symbol', { params });
  },
};
