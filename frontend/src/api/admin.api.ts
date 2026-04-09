import apiClient from './client';

// All calls use the shared apiClient → auto JWT injection + 401 refresh
export const adminApi = {
  // Dashboard
  getDashboardStats: () => apiClient.get('/admin/dashboard/stats'),

  // User Management
  getAllUsers: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient.get('/admin/users', { params }),
  getUserDetails: (userId: string) => apiClient.get(`/admin/users/${userId}`),
  updateUser: (userId: string, data: { role?: string; status?: string }) =>
    apiClient.patch(`/admin/users/${userId}`, data),
  deleteUser: (userId: string) => apiClient.delete(`/admin/users/${userId}`),

  // Strategy Management
  getAllStrategies: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/admin/strategies', { params }),
  deleteStrategy: (strategyId: string) => apiClient.delete(`/admin/strategies/${strategyId}`),

  // Backtest Management
  getAllBacktests: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient.get('/admin/backtests', { params }),

  // Portfolio Management
  getAllPortfolios: (params?: { page?: number; limit?: number; type?: string }) =>
    apiClient.get('/admin/portfolios', { params }),

  // Trade Monitoring
  getAllTrades: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/admin/trades', { params }),
  getTradeAnalytics: () => apiClient.get('/admin/trades/analytics'),

  // System Monitoring
  getSystemHealth: () => apiClient.get('/admin/system/health'),
  getActivityLogs: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/admin/system/logs', { params }),

  // Analytics
  getUserGrowthData: (days?: number) =>
    apiClient.get('/admin/analytics/user-growth', { params: { days } }),
  getTradingVolumeData: (days?: number) =>
    apiClient.get('/admin/analytics/trading-volume', { params: { days } }),

  // Notifications
  sendAnnouncement: (data: { title: string; message: string; priority?: string }) =>
    apiClient.post('/admin/notifications/announcement', data),
};
