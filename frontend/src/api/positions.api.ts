import apiClient from './client';

export interface Position {
  id: string;
  portfolioId: string;
  strategyId?: string;
  symbol: string;
  side: 'long' | 'short';
  quantity: number;
  avgEntryPrice: number;
  currentPrice: number;
  unrealizedPnl?: number;
  realizedPnl?: number;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt?: string;
  portfolio?: { name: string };
}

export const positionsApi = {
  getAll: async (portfolioId?: string) => {
    const params = portfolioId ? { portfolioId } : {};
    return await apiClient.get('/positions', { params });
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/positions/${id}`);
  },

  updatePrice: async (id: string, currentPrice: number) => {
    return await apiClient.patch(`/positions/${id}/price`, { currentPrice });
  },

  close: async (id: string, closePrice: number) => {
    return await apiClient.patch(`/positions/${id}/close`, { closePrice });
  },
};
