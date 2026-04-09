import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { subscriptionApi } from '../../../api/subscription.api';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PricingPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadPlans();
    loadCurrentSubscription();
    loadRazorpayScript();
  }, []);

  const loadRazorpayScript = () => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  };

  const loadPlans = async () => {
    try {
      const response = await subscriptionApi.getPlans();
      console.log('Plans API response:', response);

      // Handle different response structures
      const plansData = response?.data?.data || response?.data || response || [];
      console.log('Plans data:', plansData);

      setPlans(Array.isArray(plansData) ? plansData : []);
    } catch (error) {
      console.error('Failed to load plans:', error);
      toast.error('Failed to load pricing plans');
      // Set empty array so page doesn't break
      setPlans([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentSubscription = async () => {
    try {
      const response = await subscriptionApi.getMySubscription();
      setCurrentPlan(response.data?.plan);
    } catch (error) {
      console.error('Failed to load subscription:', error);
    }
  };

  const handleSubscribe = async (plan: any) => {
    if (Number(plan.price) === 0) {
      // Free plan - just redirect to dashboard
      toast.success('Welcome! You are on the Free plan.');
      navigate('/app/dashboard');
      return;
    }

    try {
      console.log('Creating order for plan:', plan);

      // Create order
      const orderResponse = await subscriptionApi.createOrder(plan.id);
      console.log('Order response:', orderResponse);

      // Handle different response structures
      const data = orderResponse?.data || orderResponse;
      const { orderId, amount, currency, paymentId, key } = data;

      if (!orderId || !key) {
        throw new Error('Invalid order response from server');
      }

      console.log('Opening Razorpay with order:', orderId);

      // Open Razorpay checkout
      const options = {
        key,
        amount,
        currency,
        name: 'AlgoTrading Platform',
        description: `${plan.displayName} Plan Subscription`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            // Verify payment
            await subscriptionApi.verifyPayment(paymentId, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            toast.success('Subscription activated successfully!');
            navigate('/app/dashboard');
          } catch (error: any) {
            console.error('Payment verification error:', error);
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: '',
          email: '',
          contact: '',
        },
        theme: {
          color: '#3B82F6',
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error: any) {
      console.error('Payment error:', error);
      console.error('Error response:', error.response);

      const errorMessage = error.response?.data?.message || error.message || 'Failed to create order';
      toast.error(errorMessage);
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'free':
        return 'border-gray-300';
      case 'basic':
        return 'border-blue-400';
      case 'pro':
        return 'border-purple-500 ring-4 ring-purple-100';
      case 'premium':
        return 'border-yellow-400';
      default:
        return 'border-gray-300';
    }
  };

  const getPlanBadge = (planName: string) => {
    if (planName === 'pro') {
      return (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <span className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">
            MOST POPULAR
          </span>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading pricing plans...</p>
        </div>
      </div>
    );
  }

  // Show message if no plans loaded
  if (!loading && plans.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Plans</h2>
          <p className="text-gray-600 mb-6">
            We're having trouble loading the pricing plans. Please check if the backend is running.
          </p>
          <button
            onClick={() => {
              setLoading(true);
              loadPlans();
            }}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-semibold"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            Start trading smarter with our algorithmic trading platform
          </p>
          <p className="text-lg text-green-600 font-semibold">
            25-30% cheaper than DHAN HQ • Multi-broker support • More features
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative bg-white rounded-2xl shadow-xl border-2 ${getPlanColor(plan.name)} p-8 hover:shadow-2xl transition-all ${plan.name === 'pro' ? 'scale-105' : ''
                }`}
            >
              {getPlanBadge(plan.name)}

              {/* Plan Name */}
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {plan.displayName}
                </h3>
                <p className="text-gray-600 text-sm">{plan.description}</p>
              </div>

              {/* Price */}
              <div className="mb-6">
                <div className="flex items-baseline">
                  <span className="text-4xl font-bold text-gray-900">
                    ₹{Number(plan.price).toLocaleString('en-IN')}
                  </span>
                  <span className="text-gray-600 ml-2">/month</span>
                </div>
                {Number(plan.price) > 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    Billed monthly • Cancel anytime
                  </p>
                )}
              </div>

              {/* Features - Show top 4 */}
              <ul className="space-y-3 mb-8">
                {(plan.features as string[]).slice(0, 4).map((feature: string, index: number) => (
                  <li key={index} className="flex items-start">
                    <Check className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700 text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <button
                onClick={() => handleSubscribe(plan)}
                disabled={currentPlan?.name === plan.name}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-all ${currentPlan?.name === plan.name
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : plan.name === 'pro'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:shadow-lg'
                      : plan.name === 'premium'
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:shadow-lg'
                        : plan.name === 'basic'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-gray-600 text-white hover:bg-gray-700'
                  }`}
              >
                {currentPlan?.name === plan.name ? 'Current Plan' : 'Get Started'}
              </button>
            </div>
          ))}
        </div>

        {/* Features Comparison */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Feature Comparison
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left py-4 px-4 font-semibold text-gray-900">Feature</th>
                  {plans.map((plan) => (
                    <th key={plan.id} className="text-center py-4 px-4 font-semibold text-gray-900">
                      {plan.displayName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-4 px-4 text-gray-700">Max Strategies</td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="text-center py-4 px-4">
                      {plan.maxStrategies === 9999 ? 'Unlimited' : plan.maxStrategies}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-4 px-4 text-gray-700">Max Deployments</td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="text-center py-4 px-4">
                      {plan.maxDeployments === 999 ? 'Unlimited' : plan.maxDeployments}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-4 px-4 text-gray-700">Advanced Orders</td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="text-center py-4 px-4">
                      {plan.advancedOrders ? (
                        <Check className="w-5 h-5 text-green-500 mx-auto" />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-4 px-4 text-gray-700">API Access</td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="text-center py-4 px-4">
                      {plan.apiAccess ? (
                        <Check className="w-5 h-5 text-green-500 mx-auto" />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 px-4 text-gray-700">Priority Support</td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="text-center py-4 px-4">
                      {plan.prioritySupport ? (
                        <Check className="w-5 h-5 text-green-500 mx-auto" />
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-12 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h2>
          <div className="max-w-3xl mx-auto space-y-4">
            <details className="bg-white rounded-lg p-6 shadow">
              <summary className="font-semibold text-gray-900 cursor-pointer">
                Can I cancel anytime?
              </summary>
              <p className="mt-2 text-gray-600">
                Yes! You can cancel your subscription anytime. Your access will continue until the end of your billing period.
              </p>
            </details>
            <details className="bg-white rounded-lg p-6 shadow">
              <summary className="font-semibold text-gray-900 cursor-pointer">
                Is my payment secure?
              </summary>
              <p className="mt-2 text-gray-600">
                Absolutely! We use Razorpay, India's most trusted payment gateway. Your payment information is encrypted and secure.
              </p>
            </details>
            <details className="bg-white rounded-lg p-6 shadow">
              <summary className="font-semibold text-gray-900 cursor-pointer">
                Can I upgrade or downgrade my plan?
              </summary>
              <p className="mt-2 text-gray-600">
                Yes! You can upgrade or downgrade your plan at any time. Changes will be reflected immediately.
              </p>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
