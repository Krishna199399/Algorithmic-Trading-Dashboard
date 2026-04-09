import apiClient from './client';

export interface Strategy {
  id: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  config: any;
  riskParameters?: any;
  symbols: string[];
  timeframe?: string;
  version: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  deployedAt?: string;
}

export interface CreateStrategyDto {
  name: string;
  description?: string;
  type: string;
  config: any;
  riskParameters?: any;
  symbols: string[];
  timeframe?: string;
  isPublic?: boolean;
}

export const strategiesApi = {
  getStrategies: async () => {
    return await apiClient.get('/strategies');
  },

  getAll: async () => {
    return await apiClient.get('/strategies');
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/strategies/${id}`);
  },

  create: async (data: CreateStrategyDto) => {
    return await apiClient.post('/strategies', data);
  },

  update: async (id: string, data: Partial<CreateStrategyDto>) => {
    return await apiClient.patch(`/strategies/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/strategies/${id}`);
  },

  deploy: async (id: string) => {
    return await apiClient.post(`/strategies/${id}/deploy`);
  },

  archive: async (id: string) => {
    return await apiClient.post(`/strategies/${id}/archive`);
  },
};

export interface StrategyTemplate {
  id: string;
  name: string;
  description: string;
  type: string;
  symbols: string[];
  timeframe: string;
  config: {
    indicators: any[];
    entryConditions: any[];
    exitConditions: any[];
  };
  riskParameters: {
    maxPositionSize: number;
    stopLossPercent: number;
    takeProfitPercent: number;
    maxDailyLoss: number;
    maxOpenPositions: number;
  };
  expectedReturn: string;
  winRate: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
}

export const strategyTemplatesApi = {
  getAll: async () => {
    return await apiClient.get('/strategies/templates');
  },

  getOne: async (id: string) => {
    return await apiClient.get(`/strategies/templates/${id}`);
  },

  createFromTemplate: async (templateId: string, customizations?: any) => {
    return await apiClient.post(
      `/strategies/from-template/${templateId}`,
      customizations || {}
    );
  },
};
