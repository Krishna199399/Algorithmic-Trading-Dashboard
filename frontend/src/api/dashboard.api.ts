import apiClient from './client';

export interface DashboardStats {
  totalPortfolioValue: number;
  totalPnl: number;
  totalPnlPercent: number;
  activeStrategies: number;
  winRate: number;
  recentTrades: Array<{
    id: string;
    symbol: string;
    side: string;
    quantity: number;
    price: number;
    pnl: number;
    executedAt: string;
  }>;
  activeStrategiesList: Array<{
    id: string;
    name: string;
    status: string;
    symbols: string[];
    pnl: number;
    winRate: number;
    totalTrades: number;
  }>;
}

export const dashboardApi = {
  // Uses shared apiClient → auto-attaches Bearer token + handles 401 refresh
  getStats: () => apiClient.get<{ success: boolean; data: DashboardStats }>('/dashboard/stats'),
};
