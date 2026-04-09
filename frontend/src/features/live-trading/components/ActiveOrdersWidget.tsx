import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { liveTradingApi } from '../../../api/live-trading.api';
import { X, Clock } from 'lucide-react';

interface ActiveOrdersWidgetProps {
  portfolioId: string;
  refreshKey: number;
  onOrderCancelled: () => void;
}

export default function ActiveOrdersWidget({
  portfolioId,
  refreshKey,
  onOrderCancelled,
}: ActiveOrdersWidgetProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, [portfolioId, refreshKey]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const response = await liveTradingApi.getActiveOrders();
      setOrders(response.data || []);
    } catch (error: any) {
      console.error('Failed to load orders:', error);
      setOrders([]);
      // Don't show error toast if it's just empty data
      if (error.response?.status !== 404) {
        toast.error('Failed to load orders');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
      await liveTradingApi.cancelOrder(orderId);
      toast.success('Order cancelled');
      onOrderCancelled();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to cancel order');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Active Orders
          </h3>
          <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium">
            {orders.length} Active
          </span>
        </div>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No active orders</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {order.symbol}
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${order.side === 'buy'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}
                    >
                      {order.side.toUpperCase()}
                    </span>
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                      {order.orderType.toUpperCase()}
                    </span>
                  </div>
                  <button
                    onClick={() => handleCancelOrder(order.id)}
                    className="p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    title="Cancel Order"
                  >
                    <X className="w-4 h-4 text-red-600" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Quantity</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {order.quantity}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Price</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      ₹{order.price.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400">Status</p>
                    <p className="font-medium text-yellow-600">
                      {order.status.toUpperCase()}
                    </p>
                  </div>
                </div>

                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
