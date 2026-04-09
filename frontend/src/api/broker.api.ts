import api from "./client";

export const brokerApi = {
  // Get Zerodha login URL
  getLoginUrl: async () => {
    const response = await api.get("/broker/zerodha/login-url");
    return response;
  },

  // Handle OAuth callback
  handleCallback: async (requestToken: string) => {
    const response = await api.post("/broker/zerodha/callback", {
      request_token: requestToken,
    });
    return response;
  },

  // Get connection status
  getStatus: async () => {
    const response = await api.get("/broker/status");
    return response;
  },

  // Disconnect broker
  disconnect: async () => {
    const response = await api.post("/broker/disconnect");
    return response;
  },

  // Place order
  placeOrder: async (orderData: {
    tradingsymbol: string;
    exchange: string;
    transaction_type: "BUY" | "SELL";
    quantity: number;
    order_type: "MARKET" | "LIMIT" | "SL" | "SL-M";
    product: "CNC" | "MIS" | "NRML";
    price?: number;
    trigger_price?: number;
    validity?: "DAY" | "IOC";
  }) => {
    const response = await api.post("/broker/orders", orderData);
    return response;
  },

  // Modify order
  modifyOrder: async (
    orderId: string,
    modifications: {
      quantity?: number;
      price?: number;
      order_type?: string;
      trigger_price?: number;
    }
  ) => {
    const response = await api.put(`/broker/orders/${orderId}`, modifications);
    return response;
  },

  // Cancel order
  cancelOrder: async (orderId: string) => {
    const response = await api.delete(`/broker/orders/${orderId}`);
    return response;
  },

  // Get orders
  getOrders: async () => {
    const response = await api.get("/broker/orders");
    return response;
  },

  // Get positions
  getPositions: async () => {
    const response = await api.get("/broker/positions");
    return response;
  },

  // Get holdings
  getHoldings: async () => {
    const response = await api.get("/broker/holdings");
    return response;
  },

  // Get margins/balance
  getMargins: async () => {
    const response = await api.get("/broker/margins");
    return response;
  },

  // Get profile
  getProfile: async () => {
    const response = await api.get("/broker/profile");
    return response;
  },

  // Sync positions
  syncPositions: async () => {
    const response = await api.post("/broker/sync/positions");
    return response;
  },
};
