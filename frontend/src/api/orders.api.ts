import apiClient from './client';

export interface Order {
  id: string;
  portfolioId: string;
  strategyId?: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop';
  quantity: number;
  limitPrice?: number;
  stopPrice?: number;
  status: string;
  filledQuantity?: number;
  avgFillPrice?: number;
  createdAt: string;
}

export interface CreateOrderDto {
  portfolioId: string;
  strategyId?: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop';
  quantity: number;
  limitPrice?: number;
  stopPrice?: number;
  currentPrice?: number;
}

export const ordersApi = {
  getAll: async (portfolioId?: string) => {
    const params = portfolioId ? { portfolioId } : {};
    return await apiClient.get('/orders', { params });
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/orders/${id}`);
  },

  create: async (data: CreateOrderDto) => {
    return await apiClient.post('/orders', data);
  },

  execute: async (id: string, executionPrice: number) => {
    return await apiClient.post(`/orders/${id}/execute`, { executionPrice });
  },

  cancel: async (id: string) => {
    return await apiClient.delete(`/orders/${id}`);
  },
};
