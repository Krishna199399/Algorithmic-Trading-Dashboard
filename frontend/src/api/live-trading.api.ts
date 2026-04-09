import apiClient from './client';

export interface PlaceOrderRequest {
  symbol: string;
  exchange?: string;
  side: 'buy' | 'sell';
  quantity: number;
  orderType: 'market' | 'limit' | 'sl' | 'sl-m';
  price?: number;
  triggerPrice?: number;
  product?: 'MIS' | 'CNC' | 'NRML';
  validity?: 'DAY' | 'IOC';
}

export const liveTradingApi = {
  placeOrder: (data: PlaceOrderRequest) =>
    apiClient.post('/live-trading/order', data).then((r: any) => r.data),

  getOrders: () =>
    apiClient.get('/live-trading/orders').then((r: any) => r.data),

  getActiveOrders: () =>
    apiClient.get('/live-trading/active-orders').then((r: any) => r.data),

  cancelOrder: (orderId: string) =>
    apiClient.delete(`/live-trading/order/${orderId}`).then((r: any) => r.data),

  getPositions: () =>
    apiClient.get('/live-trading/positions').then((r: any) => r.data),

  closePosition: (positionId: string) =>
    apiClient.post(`/live-trading/position/${positionId}/close`, {}).then((r: any) => r.data),

  getMargin: (symbol: string, qty: number, side: string, product: string = 'MIS') =>
    apiClient.get('/live-trading/margin', {
      params: { symbol, qty, side, product },
    }).then((r: any) => r.data),

  getWatchlist: () =>
    apiClient.get('/live-trading/watchlist').then((r: any) => r.data),

  getRiskMetrics: (portfolioId?: string) =>
    apiClient.get('/live-trading/risk-metrics', {
      params: portfolioId ? { portfolioId } : {},
    }).then((r: any) => r.data),
};
