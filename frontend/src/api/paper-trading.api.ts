import apiClient from './client';

export interface PaperPortfolio {
  id: string;
  name: string;
  description?: string;
  initialCapital: number;
  currentCapital: number;
  totalPnl: number;
  totalPnlPercent: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaperPosition {
  id: string;
  portfolioId: string;
  symbol: string;
  side: string;
  quantity: number;
  avgEntryPrice: number;
  currentPrice?: number;
  unrealizedPnl?: number;
  unrealizedPnlPercent?: number;
  realizedPnl: number;
  openedAt: string;
  closedAt?: string;
  status: string;
}

export interface PaperOrder {
  id: string;
  portfolioId: string;
  symbol: string;
  side: string;
  type: string;
  quantity: number;
  filledQuantity: number;
  limitPrice?: number;
  stopPrice?: number;
  avgFillPrice?: number;
  status: string;
  timeInForce: string;
  submittedAt?: string;
  filledAt?: string;
  cancelledAt?: string;
  createdAt: string;
}

export interface PaperTrade {
  id: string;
  portfolioId: string;
  symbol: string;
  side: string;
  quantity: number;
  price: number;
  commission: number;
  pnl?: number;
  executedAt: string;
}

export interface PaperStatistics {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  totalPnl: number;
  totalPnlPercent: number;
  avgWin: number;
  avgLoss: number;
  openPositions: number;
  totalUnrealizedPnl: number;
  currentCapital: number;
  initialCapital: number;
}

export interface CreatePaperPortfolioDto {
  name: string;
  description?: string;
  initialCapital: number;
}

export interface PlacePaperOrderDto {
  portfolioId: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop';
  quantity: number;
  limitPrice?: number;
  stopPrice?: number;
}

export const paperTradingApi = {
  // Portfolios
  createPortfolio: (data: CreatePaperPortfolioDto) =>
    apiClient.post('/paper-trading/portfolios', data),

  getPortfolios: () =>
    apiClient.get('/paper-trading/portfolios'),

  getPortfolio: (id: string) =>
    apiClient.get(`/paper-trading/portfolios/${id}`),

  // Orders
  placeOrder: (data: PlacePaperOrderDto) =>
    apiClient.post('/paper-trading/orders', data),

  cancelOrder: (id: string) =>
    apiClient.delete(`/paper-trading/orders/${id}`),

  getOrders: (portfolioId: string) =>
    apiClient.get(`/paper-trading/portfolios/${portfolioId}/orders`),

  // Positions
  getPositions: (portfolioId: string) =>
    apiClient.get(`/paper-trading/portfolios/${portfolioId}/positions`),

  // Trades
  getTrades: (portfolioId: string) =>
    apiClient.get(`/paper-trading/portfolios/${portfolioId}/trades`),

  // Statistics
  getStatistics: (portfolioId: string) =>
    apiClient.get(`/paper-trading/portfolios/${portfolioId}/statistics`),
};
