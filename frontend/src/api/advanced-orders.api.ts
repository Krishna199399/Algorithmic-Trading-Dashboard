import apiClient from './client';

export const advancedOrdersApi = {
  // Create GTT Order
  createGTTOrder: async (data: {
    symbol: string;
    exchange: string;
    triggerPrice: number;
    orderType: 'MARKET' | 'LIMIT';
    limitPrice?: number;
    quantity: number;
    transactionType: 'BUY' | 'SELL';
    product: 'CNC' | 'MIS' | 'NRML';
    validity?: 'DAY' | 'IOC' | 'GTT';
    expiryDate?: Date;
  }) => {
    const response = await apiClient.post('/advanced-orders/gtt', data);
    return response;
  },

  // Create Bracket Order
  createBracketOrder: async (data: {
    symbol: string;
    exchange: string;
    quantity: number;
    entryPrice: number;
    targetPrice: number;
    stopLossPrice: number;
    transactionType: 'BUY' | 'SELL';
    product: 'MIS' | 'NRML';
  }) => {
    const response = await apiClient.post('/advanced-orders/bracket', data);
    return response;
  },

  // Create Cover Order
  createCoverOrder: async (data: {
    symbol: string;
    exchange: string;
    quantity: number;
    price?: number;
    stopLossPrice: number;
    transactionType: 'BUY' | 'SELL';
  }) => {
    const response = await apiClient.post('/advanced-orders/cover', data);
    return response;
  },

  // Get all advanced orders
  getAdvancedOrders: async () => {
    const response = await apiClient.get('/advanced-orders');
    return response;
  },

  // Cancel GTT order
  cancelGTTOrder: async (id: string) => {
    const response = await apiClient.delete(`/advanced-orders/gtt/${id}`);
    return response;
  },
};
