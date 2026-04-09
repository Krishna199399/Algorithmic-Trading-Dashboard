import apiClient from './client';

export interface Backtest {
  id: string;
  strategyId: string;
  name?: string;
  symbols: string[];
  startDate: string;
  endDate: string;
  initialCapital: number;
  status: string;
  progress: number;
  createdAt: string;
  completedAt?: string;
  strategy?: { name: string };
  results?: {
    totalTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRate: number;
    totalPnl: number;
    totalReturn: number;
    profitFactor: number;
    maxDrawdown: number;
    sharpeRatio: number;
  };
}

export interface CreateBacktestDto {
  strategyId: string;
  name?: string;
  symbols: string[];
  symbol?: string; // For backward compatibility
  startDate: string;
  endDate: string;
  initialCapital: number;
}

export const backtestsApi = {
  getAll: async (strategyId?: string) => {
    const params = strategyId ? { strategyId } : {};
    return await apiClient.get('/backtests', { params });
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/backtests/${id}`);
  },

  compare: async (ids: string[]) => {
    return await apiClient.get('/backtests/compare', {
      params: { ids: ids.join(',') },
    });
  },

  create: async (data: CreateBacktestDto) => {
    return await apiClient.post('/backtests', data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/backtests/${id}`);
  },
};
