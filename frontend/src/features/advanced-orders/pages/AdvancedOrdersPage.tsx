import { useState, useEffect } from 'react';
import { Plus, Target, Shield, Zap } from 'lucide-react';
import { advancedOrdersApi } from '../../../api/advanced-orders.api';
import { toast } from 'react-hot-toast';
import GTTOrderModal from '../components/GTTOrderModal';
import BracketOrderModal from '../components/BracketOrderModal';
import CoverOrderModal from '../components/CoverOrderModal';

export default function AdvancedOrdersPage() {
  const [orders, setOrders] = useState<any>({ gttOrders: [], bracketOrders: [], coverOrders: [] });
  const [loading, setLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  const [showGTTModal, setShowGTTModal] = useState(false);
  const [showBracketModal, setShowBracketModal] = useState(false);
  const [showCoverModal, setShowCoverModal] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setError(null);
      const response = await advancedOrdersApi.getAdvancedOrders();
      // Handle both response.data and response.data.data structures
      const data = response.data?.data || response.data || { gttOrders: [], bracketOrders: [], coverOrders: [] };
      setOrders(data);
    } catch (err: any) {
      console.error('Failed to fetch orders:', err);
      const errorMessage = err.response?.data?.message || 'Failed to load orders';
      setError(errorMessage);
      toast.error(errorMessage);
      // Set empty arrays on error so page doesn't break
      setOrders({ gttOrders: [], bracketOrders: [], coverOrders: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelGTT = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this GTT order?')) return;

    try {
      await advancedOrdersApi.cancelGTTOrder(id);
      toast.success('GTT order cancelled');
      fetchOrders();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
      case 'ENTRY_FILLED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
      case 'ENTRY_PLACED':
        return 'bg-yellow-100 text-yellow-800';
      case 'TRIGGERED':
      case 'TARGET_HIT':
        return 'bg-blue-100 text-blue-800';
      case 'CANCELLED':
      case 'FAILED':
      case 'STOP_LOSS_HIT':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Advanced Orders</h1>
        <p className="text-gray-600 mt-1">
          GTT, Bracket, and Cover orders for advanced trading
        </p>
      </div>

      {/* Order Type Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">GTT Orders</h3>
                <p className="text-sm text-gray-600">Good Till Triggered</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Set trigger price and order executes automatically when price is reached
          </p>
          <button
            onClick={() => setShowGTTModal(true)}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 inline mr-2" />
            Create GTT Order
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Bracket Orders</h3>
                <p className="text-sm text-gray-600">Entry + Target + SL</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Place entry order with automatic target and stop loss
          </p>
          <button
            onClick={() => setShowBracketModal(true)}
            className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Plus className="w-4 h-4 inline mr-2" />
            Create Bracket Order
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Cover Orders</h3>
                <p className="text-sm text-gray-600">Entry + Stop Loss</p>
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Place order with mandatory stop loss for risk management
          </p>
          <button
            onClick={() => setShowCoverModal(true)}
            className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <Plus className="w-4 h-4 inline mr-2" />
            Create Cover Order
          </button>
        </div>
      </div>

      {/* GTT Orders */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">GTT Orders ({orders.gttOrders?.length || 0})</h2>
        {orders.gttOrders && orders.gttOrders.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Symbol</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trigger Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.gttOrders.map((order: any) => (
                  <tr key={order.id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{order.symbol}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs ${order.transactionType === 'BUY' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                        {order.transactionType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">₹{Number(order.triggerPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{Number(order.quantity)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(order.expiryDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {order.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleCancelGTT(order.id)}
                          className="text-red-600 hover:text-red-800 text-sm font-medium"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            No GTT orders yet
          </div>
        )}
      </div>

      {/* Bracket Orders */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Bracket Orders ({orders.bracketOrders?.length || 0})</h2>
        {orders.bracketOrders && orders.bracketOrders.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Symbol</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entry</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Target</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stop Loss</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.bracketOrders.map((order: any) => (
                  <tr key={order.id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{order.symbol}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs ${order.transactionType === 'BUY' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                        {order.transactionType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">₹{Number(order.entryPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-green-600">₹{Number(order.targetPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-red-600">₹{Number(order.stopLossPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{Number(order.quantity)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            No bracket orders yet
          </div>
        )}
      </div>

      {/* Cover Orders */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Cover Orders ({orders.coverOrders?.length || 0})</h2>
        {orders.coverOrders && orders.coverOrders.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Symbol</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stop Loss</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.coverOrders.map((order: any) => (
                  <tr key={order.id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{order.symbol}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs ${order.transactionType === 'BUY' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                        {order.transactionType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {order.price ? `₹${Number(order.price).toFixed(2)}` : 'MARKET'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-red-600">₹{Number(order.stopLossPrice).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{Number(order.quantity)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md p-8 text-center text-gray-500">
            No cover orders yet
          </div>
        )}
      </div>

      {/* Modals */}
      {showGTTModal && (
        <GTTOrderModal
          onClose={() => setShowGTTModal(false)}
          onSuccess={() => {
            setShowGTTModal(false);
            fetchOrders();
          }}
        />
      )}

      {showBracketModal && (
        <BracketOrderModal
          onClose={() => setShowBracketModal(false)}
          onSuccess={() => {
            setShowBracketModal(false);
            fetchOrders();
          }}
        />
      )}

      {showCoverModal && (
        <CoverOrderModal
          onClose={() => setShowCoverModal(false)}
          onSuccess={() => {
            setShowCoverModal(false);
            fetchOrders();
          }}
        />
      )}
    </div>
  );
}
