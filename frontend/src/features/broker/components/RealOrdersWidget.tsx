import { useState, useEffect } from "react";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";

interface RealOrdersWidgetProps {
  onOrderCancelled: () => void;
}

export default function RealOrdersWidget({ onOrderCancelled }: RealOrdersWidgetProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await brokerApi.getOrders();
      setOrders(response.data || []);
    } catch (error: any) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    try {
      setCancellingOrderId(orderId);
      await brokerApi.cancelOrder(orderId);
      toast.success("Order cancelled successfully");
      await fetchOrders();
      onOrderCancelled();
    } catch (error: any) {
      console.error("Failed to cancel order:", error);
      toast.error(error.response?.data?.message || "Failed to cancel order");
    } finally {
      setCancellingOrderId(null);
    }
  };

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower.includes("complete") || statusLower.includes("filled")) {
      return "bg-green-100 text-green-800";
    }
    if (statusLower.includes("reject") || statusLower.includes("cancel")) {
      return "bg-red-100 text-red-800";
    }
    if (statusLower.includes("pending") || statusLower.includes("open")) {
      return "bg-yellow-100 text-yellow-800";
    }
    return "bg-gray-100 text-gray-800";
  };

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const pendingOrders = orders.filter(
    (order) =>
      order.status.toLowerCase().includes("open") ||
      order.status.toLowerCase().includes("pending")
  );

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold">Orders</h2>
          <p className="text-sm text-gray-600 mt-1">
            {pendingOrders.length} pending • {orders.length} total today
          </p>
        </div>
        <button
          onClick={fetchOrders}
          className="px-3 py-1 text-sm text-primary-600 hover:bg-primary-50 rounded-lg"
        >
          Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="w-16 h-16 text-gray-300 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <p className="text-gray-500">No orders today</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {orders.map((order) => (
            <div
              key={order.order_id}
              className="border border-gray-200 rounded-lg p-4 hover:border-gray-300"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-lg">
                      {order.tradingsymbol}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        order.transaction_type === "BUY"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {order.transaction_type}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {order.exchange} • {order.product}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(
                    order.status
                  )}`}
                >
                  {order.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                <div>
                  <p className="text-gray-600">Order Type</p>
                  <p className="font-medium">{order.order_type}</p>
                </div>
                <div>
                  <p className="text-gray-600">Quantity</p>
                  <p className="font-medium">
                    {order.filled_quantity || 0} / {order.quantity}
                  </p>
                </div>
                {order.price && (
                  <div>
                    <p className="text-gray-600">Price</p>
                    <p className="font-medium">{formatCurrency(order.price)}</p>
                  </div>
                )}
                {order.average_price && (
                  <div>
                    <p className="text-gray-600">Avg Fill Price</p>
                    <p className="font-medium">{formatCurrency(order.average_price)}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Order ID: {order.order_id}</span>
                {(order.status.toLowerCase().includes("open") ||
                  order.status.toLowerCase().includes("pending")) && (
                  <button
                    onClick={() => handleCancelOrder(order.order_id)}
                    disabled={cancellingOrderId === order.order_id}
                    className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                  >
                    {cancellingOrderId === order.order_id ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 text-xs text-gray-500 flex items-center justify-between">
        <span>Auto-refreshes every 10 seconds</span>
        <span>Last updated: {new Date().toLocaleTimeString()}</span>
      </div>
    </div>
  );
}
