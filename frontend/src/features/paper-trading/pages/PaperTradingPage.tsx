import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { paperTradingApi, PlacePaperOrderDto } from '../../../api/paper-trading.api';
import { portfoliosApi } from '../../../api/portfolios.api';
import { formatCurrency, formatNumber, formatPercentage } from '../../../utils/formatters';

export default function PaperTradingPage() {
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState<string>('');
  const [orders, setOrders] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showCreatePortfolio, setShowCreatePortfolio] = useState(false);

  const [portfolioForm, setPortfolioForm] = useState({
    name: '',
    description: '',
    initialCapital: 100000,
  });

  const [orderForm, setOrderForm] = useState<PlacePaperOrderDto>({
    portfolioId: '',
    symbol: '',
    side: 'buy',
    type: 'market',
    quantity: 1,
  });

  useEffect(() => {
    loadPortfolios();
  }, []);

  useEffect(() => {
    if (selectedPortfolio) {
      loadPortfolioData();
      const interval = setInterval(loadPortfolioData, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [selectedPortfolio]);


  const loadPortfolios = async () => {
    try {
      const response = await portfoliosApi.getAll() as any;
      const allPortfolios = response.data?.data || response.data || [];
      
      // Filter for paper trading portfolios only
      let paperPortfolios = allPortfolios.filter((p: any) => p.type === 'paper');
      
      // Fallback: if no paper portfolios found, show all portfolios
      // (for backwards compatibility with portfolios created without type)
      if (paperPortfolios.length === 0 && allPortfolios.length > 0) {
        console.warn('No paper portfolios found, showing all portfolios');
        paperPortfolios = allPortfolios;
      }
      
      setPortfolios(paperPortfolios);
      if (paperPortfolios.length > 0 && !selectedPortfolio) {
        setSelectedPortfolio(paperPortfolios[0].id);
        setOrderForm(prev => ({ ...prev, portfolioId: paperPortfolios[0].id }));
      }
    } catch (error) {
      console.error('Failed to load portfolios:', error);
      setPortfolios([]);
    }
  };

  const loadPortfolioData = async () => {
    if (!selectedPortfolio) return;

    try {
      const [ordersRes, positionsRes, tradesRes, statsRes] = await Promise.all([
        paperTradingApi.getOrders(selectedPortfolio),
        paperTradingApi.getPositions(selectedPortfolio),
        paperTradingApi.getTrades(selectedPortfolio),
        paperTradingApi.getStatistics(selectedPortfolio),
      ]);

      setOrders((ordersRes as any).data || []);
      setPositions((positionsRes as any).data || []);
      setTrades((tradesRes as any).data || []);
      setStatistics((statsRes as any).data || null);
    } catch (error) {
      console.error('Failed to load portfolio data:', error);
    }
  };

  const handleCreatePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await paperTradingApi.createPortfolio(portfolioForm);
      alert('Paper portfolio created successfully!');
      setShowCreatePortfolio(false);
      setPortfolioForm({ name: '', description: '', initialCapital: 100000 });
      loadPortfolios();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to create portfolio');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await paperTradingApi.placeOrder(orderForm);
      alert('Order placed successfully!');
      setOrderForm({
        portfolioId: selectedPortfolio,
        symbol: '',
        side: 'buy',
        type: 'market',
        quantity: 1,
      });
      loadPortfolioData();
      loadPortfolios();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!confirm('Cancel this order?')) return;

    try {
      await paperTradingApi.cancelOrder(orderId);
      alert('Order cancelled');
      loadPortfolioData();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to cancel order');
    }
  };

  const currentPortfolio = portfolios.find(p => p.id === selectedPortfolio);


  return (
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Paper Trading</h1>
          <p className="text-gray-600 dark:text-gray-400">Practice trading with virtual money</p>
        </div>
        <div className="flex items-center space-x-4">
          {portfolios.length > 0 && (
            <select
              value={selectedPortfolio}
              onChange={(e) => {
                setSelectedPortfolio(e.target.value);
                setOrderForm(prev => ({ ...prev, portfolioId: e.target.value }));
              }}
              className="px-4 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
            >
              {portfolios.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <button
            onClick={() => setShowCreatePortfolio(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg"
          >
            <Plus className="w-5 h-5" />
            <span>New Portfolio</span>
          </button>
        </div>
      </div>

      {/* Create Portfolio Modal */}
      {showCreatePortfolio && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Create Paper Portfolio</h2>
            <form onSubmit={handleCreatePortfolio} className="space-y-4">
              <div>
                <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Portfolio Name *</label>
                <input
                  type="text"
                  value={portfolioForm.name}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, name: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Description</label>
                <textarea
                  value={portfolioForm.description}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, description: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Initial Capital (₹) *</label>
                <input
                  type="number"
                  value={portfolioForm.initialCapital}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, initialCapital: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  required
                  min="10000"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreatePortfolio(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-dark-700 text-gray-900 dark:text-white rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Portfolio Stats */}
      {currentPortfolio && statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Portfolio Value</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(statistics.currentCapital)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Initial: {formatCurrency(statistics.initialCapital)}
            </p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total P&L</p>
            <p className={`text-2xl font-bold ${statistics.totalPnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {formatCurrency(statistics.totalPnl)}
            </p>
            <p className={`text-xs ${statistics.totalPnlPercent >= 0 ? 'text-green-500' : 'text-red-500'} mt-1`}>
              {formatPercentage(statistics.totalPnlPercent)}
            </p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Win Rate</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatPercentage(statistics.winRate)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {statistics.winningTrades}W / {statistics.losingTrades}L
            </p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Open Positions</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {statistics.openPositions}
            </p>
            <p className={`text-xs ${statistics.totalUnrealizedPnl >= 0 ? 'text-green-500' : 'text-red-500'} mt-1`}>
              Unrealized: {formatCurrency(statistics.totalUnrealizedPnl)}
            </p>
          </div>
        </div>
      )}

      {portfolios.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400 mb-4">No paper portfolios yet</p>
          <button
            onClick={() => setShowCreatePortfolio(true)}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg"
          >
            Create Your First Portfolio
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Order Form */}
            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Place Order</h2>
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <div>
                  <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Symbol *</label>
                  <input
                    type="text"
                    value={orderForm.symbol}
                    onChange={(e) => setOrderForm({ ...orderForm, symbol: e.target.value.toUpperCase() })}
                    placeholder="e.g., RELIANCE"
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Side *</label>
                    <select
                      value={orderForm.side}
                      onChange={(e) => setOrderForm({ ...orderForm, side: e.target.value as 'buy' | 'sell' })}
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                    >
                      <option value="buy">Buy</option>
                      <option value="sell">Sell</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Type *</label>
                    <select
                      value={orderForm.type}
                      onChange={(e) => setOrderForm({ ...orderForm, type: e.target.value as any })}
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                    >
                      <option value="market">Market</option>
                      <option value="limit">Limit</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Quantity *</label>
                  <input
                    type="number"
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm({ ...orderForm, quantity: Number(e.target.value) })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                    required
                    min="1"
                  />
                </div>
                {orderForm.type === 'limit' && (
                  <div>
                    <label className="block text-sm mb-2 text-gray-700 dark:text-gray-300">Limit Price (₹) *</label>
                    <input
                      type="number"
                      value={orderForm.limitPrice || ''}
                      onChange={(e) => setOrderForm({ ...orderForm, limitPrice: Number(e.target.value) })}
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                      step="0.01"
                      required
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-lg font-semibold text-white ${
                    orderForm.side === 'buy'
                      ? 'bg-green-600 hover:bg-green-700'
                      : 'bg-red-600 hover:bg-red-700'
                  } disabled:opacity-50`}
                >
                  {loading ? 'Placing...' : `${orderForm.side === 'buy' ? 'Buy' : 'Sell'} ${orderForm.symbol || 'Stock'}`}
                </button>
              </form>
            </div>


            {/* Positions & Orders */}
            <div className="lg:col-span-2 space-y-6">
              {/* Open Positions */}
              <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
                <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Open Positions</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-dark-700">
                        <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Symbol</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Qty</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Avg Entry</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Current</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">P&L</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">P&L %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.filter(p => p.status === 'open').length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-400 dark:text-gray-500">
                            No open positions
                          </td>
                        </tr>
                      ) : (
                        positions.filter(p => p.status === 'open').map((position) => (
                          <tr key={position.id} className="border-b border-gray-200 dark:border-dark-700">
                            <td className="py-3 px-2 font-medium text-gray-900 dark:text-white">{position.symbol}</td>
                            <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatNumber(position.quantity)}</td>
                            <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatCurrency(position.avgEntryPrice)}</td>
                            <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatCurrency(position.currentPrice || 0)}</td>
                            <td className={`py-3 px-2 text-right font-semibold ${(position.unrealizedPnl || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                              {formatCurrency(position.unrealizedPnl || 0)}
                            </td>
                            <td className={`py-3 px-2 text-right font-semibold ${(position.unrealizedPnlPercent || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                              {formatPercentage(position.unrealizedPnlPercent || 0)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
                <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Recent Orders</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-dark-700">
                        <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Symbol</th>
                        <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Side</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Qty</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Price</th>
                        <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Status</th>
                        <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-gray-400 dark:text-gray-500">
                            No orders yet
                          </td>
                        </tr>
                      ) : (
                        orders.slice(0, 10).map((order) => (
                          <tr key={order.id} className="border-b border-gray-200 dark:border-dark-700">
                            <td className="py-3 px-2 font-medium text-gray-900 dark:text-white">{order.symbol}</td>
                            <td className="py-3 px-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                order.side === 'buy' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                              }`}>
                                {order.side.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatNumber(order.quantity)}</td>
                            <td className="py-3 px-2 text-right text-gray-900 dark:text-white">
                              {order.avgFillPrice ? formatCurrency(order.avgFillPrice) : '-'}
                            </td>
                            <td className="py-3 px-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                order.status === 'filled' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                                order.status === 'cancelled' ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' :
                                'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                              }`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3 px-2 text-right">
                              {order.status === 'pending' && (
                                <button
                                  onClick={() => handleCancelOrder(order.id)}
                                  className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 text-sm"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Trades */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Recent Trades</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-700">
                    <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Time</th>
                    <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Symbol</th>
                    <th className="text-left py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Side</th>
                    <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Quantity</th>
                    <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Price</th>
                    <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">Commission</th>
                    <th className="text-right py-3 px-2 text-sm text-gray-700 dark:text-gray-300">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-400 dark:text-gray-500">
                        No trades yet
                      </td>
                    </tr>
                  ) : (
                    trades.slice(0, 20).map((trade) => (
                      <tr key={trade.id} className="border-b border-gray-200 dark:border-dark-700">
                        <td className="py-3 px-2 text-sm text-gray-700 dark:text-gray-300">
                          {new Date(trade.executedAt).toLocaleTimeString()}
                        </td>
                        <td className="py-3 px-2 font-medium text-gray-900 dark:text-white">{trade.symbol}</td>
                        <td className="py-3 px-2">
                          <span className={`px-2 py-1 rounded text-xs ${
                            trade.side === 'buy' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                          }`}>
                            {trade.side.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatNumber(trade.quantity)}</td>
                        <td className="py-3 px-2 text-right text-gray-900 dark:text-white">{formatCurrency(trade.price)}</td>
                        <td className="py-3 px-2 text-right text-gray-700 dark:text-gray-300">{formatCurrency(trade.commission)}</td>
                        <td className={`py-3 px-2 text-right font-semibold ${
                          (trade.pnl || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {trade.pnl ? formatCurrency(trade.pnl) : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
