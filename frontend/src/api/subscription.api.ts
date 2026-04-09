import apiClient from './client';

export const subscriptionApi = {
  // Get all subscription plans
  getPlans: () => apiClient.get('/subscription/plans'),

  // Get user's current subscription
  getMySubscription: () => apiClient.get('/subscription/my-subscription'),

  // Create payment order
  createOrder: (planId: string) =>
    apiClient.post('/subscription/create-order', { planId }),

  // Verify payment
  verifyPayment: (
    paymentId: string,
    data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ) => apiClient.post(`/subscription/verify-payment/${paymentId}`, data),

  // Cancel subscription
  cancelSubscription: (subscriptionId: string) =>
    apiClient.post(`/subscription/cancel/${subscriptionId}`),

  // Check feature access
  checkFeatureAccess: (feature: string) =>
    apiClient.get(`/subscription/feature-access/${feature}`),

  // Get usage limits
  getUsageLimits: () => apiClient.get('/subscription/usage-limits'),
};
