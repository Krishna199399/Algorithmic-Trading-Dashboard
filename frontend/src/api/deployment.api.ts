import api from "./client";

export const deploymentApi = {
  // Deploy a strategy
  deployStrategy: async (data: {
    strategyId: string;
    name: string;
    mode?: string;
    schedule?: any;
    dailyLossLimit?: number;
    maxPositions?: number;
    maxOrdersPerDay?: number;
    positionSizeLimit?: number;
    autoExecute?: boolean;
    requireApproval?: boolean;
  }) => {
    const response = await api.post("/strategy-deployment", data);
    return response;
  },

  // Get all deployments
  getDeployments: async () => {
    const response = await api.get("/strategy-deployment");
    return response;
  },

  // Get deployment details
  getDeploymentDetails: async (id: string) => {
    const response = await api.get(`/strategy-deployment/${id}`);
    return response;
  },

  // Get deployment statistics
  getDeploymentStats: async (id: string) => {
    const response = await api.get(`/strategy-deployment/${id}/stats`);
    return response;
  },

  // Start deployment
  startDeployment: async (id: string) => {
    const response = await api.post(`/strategy-deployment/${id}/start`);
    return response;
  },

  // Stop deployment
  stopDeployment: async (id: string) => {
    const response = await api.post(`/strategy-deployment/${id}/stop`);
    return response;
  },

  // Pause deployment
  pauseDeployment: async (id: string) => {
    const response = await api.post(`/strategy-deployment/${id}/pause`);
    return response;
  },
};
