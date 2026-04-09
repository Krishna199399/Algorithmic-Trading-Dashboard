import apiClient from './client';

export interface Portfolio {
  id: string;
  name: string;
  type: 'paper' | 'live';
  initialCapital: number;
  currentCapital: number;
  currency: string;
  status: string;
  createdAt: string;
}

export interface PortfolioPerformance {
  totalReturn: number;
  totalReturnPercent: number;
  totalPnl: number;
  openPositions: number;
  closedPositions: number;
  totalTrades: number;
  winRate: number;
}

export const portfoliosApi = {
  getAll: async () => {
    return await apiClient.get('/portfolios');
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/portfolios/${id}`);
  },

  getPerformance: async (id: string) => {
    return await apiClient.get(`/portfolios/${id}/performance`);
  },

  create: async (data: { name: string; type: 'paper' | 'live'; initialCapital: number }) => {
    return await apiClient.post('/portfolios', data);
  },

  update: async (id: string, data: Partial<Portfolio>) => {
    return await apiClient.patch(`/portfolios/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/portfolios/${id}`);
  },
};
