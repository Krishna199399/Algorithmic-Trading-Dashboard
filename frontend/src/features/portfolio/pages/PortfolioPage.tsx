import { useState, useEffect } from 'react';
import { Plus, TrendingUp, TrendingDown, Briefcase, DollarSign } from 'lucide-react';
import { portfoliosApi } from '../../../api/portfolios.api';
import { positionsApi } from '../../../api/positions.api';
import { formatCurrency, formatPercentage, formatNumber } from '../../../utils/formatters';

export default function PortfolioPage() {
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState<any>(null);
  const [positions, setPositions] = useState<any[]>([]);
  const [performance, setPerformance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newPortfolio, setNewPortfolio] = useState<{
    name: string;
    type: 'paper' | 'live';
    initialCapital: number;
  }>({
    name: '',
    type: 'paper',
    initialCapital: 100000,
  });

  useEffect(() => {
    loadPortfolios();
  }, []);

  useEffect(() => {
    if (selectedPortfolio) {
      loadPositions();
      loadPerformance();
    }
  }, [selectedPortfolio]);

  const loadPortfolios = async () => {
    try {
      const response = await portfoliosApi.getAll() as any;
      setPortfolios(response.data || []);
      if ((response.data || []).length > 0 && !selectedPortfolio) {
        setSelectedPortfolio(response.data[0]);
      }
    } catch (error) {
      console.error('Failed to load portfolios:', error);
      setPortfolios([]);
    } finally {
      setLoading(false);
    }
  };

  const loadPositions = async () => {
    try {
      const response = await positionsApi.getAll(selectedPortfolio.id) as any;
      setPositions(response.data || []);
    } catch (error) {
      console.error('Failed to load positions:', error);
      setPositions([]);
    }
  };

  const loadPerformance = async () => {
    try {
      const response = await portfoliosApi.getPerformance(selectedPortfolio.id) as any;
      setPerformance(response.data || null);
    } catch (error) {
      console.error('Failed to load performance:', error);
      setPerformance(null);
    }
  };

  const handleCreatePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await portfoliosApi.create(newPortfolio);
      alert('Portfolio created successfully!');
      setShowCreateModal(false);
      setNewPortfolio({ name: '', type: 'paper', initialCapital: 100000 });
      loadPortfolios();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to create portfolio');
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
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Portfolio</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your trading portfolios and positions
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
        >
          <Plus className="w-5 h-5" />
          <span>New Portfolio</span>
        </button>
      </div>

      {/* Portfolio Selector */}
      {portfolios.length > 0 && (
        <div className="flex space-x-2 overflow-x-auto pb-2">
          {portfolios.map((portfolio) => (
            <button
              key={portfolio.id}
              onClick={() => setSelectedPortfolio(portfolio)}
              className={`px-6 py-3 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                selectedPortfolio?.id === portfolio.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-dark-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark-700'
              }`}
            >
              {portfolio.name}
            </button>
          ))}
        </div>
      )}

      {selectedPortfolio && (
        <>
          {/* Portfolio Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">Initial Capital</p>
                <DollarSign className="w-5 h-5 text-gray-400" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(selectedPortfolio.initialCapital)}
              </p>
            </div>

            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">Current Value</p>
                <Briefcase className="w-5 h-5 text-gray-400" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(selectedPortfolio.currentCapital)}
              </p>
            </div>

            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">Total P&L</p>
                {selectedPortfolio.currentCapital >= selectedPortfolio.initialCapital ? (
                  <TrendingUp className="w-5 h-5 text-green-500" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-red-500" />
                )}
              </div>
              <p
                className={`text-2xl font-bold ${
                  selectedPortfolio.currentCapital >= selectedPortfolio.initialCapital
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {formatCurrency(selectedPortfolio.currentCapital - selectedPortfolio.initialCapital)}
              </p>
            </div>

            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-gray-500 dark:text-gray-400">Return</p>
                <TrendingUp className="w-5 h-5 text-gray-400" />
              </div>
              <p
                className={`text-2xl font-bold ${
                  selectedPortfolio.currentCapital >= selectedPortfolio.initialCapital
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {formatPercentage(
                  ((selectedPortfolio.currentCapital - selectedPortfolio.initialCapital) /
                    selectedPortfolio.initialCapital) *
                    100
                )}
              </p>
            </div>
          </div>

          {/* Performance Metrics */}
          {performance && (
            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                Performance Metrics
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Trades</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {performance.metrics.totalTrades}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Winning Trades</p>
                  <p className="text-xl font-bold text-green-600">
                    {performance.metrics.winningTrades}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Losing Trades</p>
                  <p className="text-xl font-bold text-red-600">
                    {performance.metrics.losingTrades}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Win Rate</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatPercentage(performance.metrics.winRate)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Return</p>
                  <p
                    className={`text-xl font-bold ${
                      performance.metrics.totalReturn >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {formatPercentage(performance.metrics.totalReturn)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Open Positions */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Open Positions</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-700">
                    <th className="text-left py-3 px-2 text-gray-700 dark:text-gray-300">Symbol</th>
                    <th className="text-left py-3 px-2 text-gray-700 dark:text-gray-300">Side</th>
                    <th className="text-right py-3 px-2 text-gray-700 dark:text-gray-300">Quantity</th>
                    <th className="text-right py-3 px-2 text-gray-700 dark:text-gray-300">Avg Entry</th>
                    <th className="text-right py-3 px-2 text-gray-700 dark:text-gray-300">Current Price</th>
                    <th className="text-right py-3 px-2 text-gray-700 dark:text-gray-300">P&L</th>
                    <th className="text-right py-3 px-2 text-gray-700 dark:text-gray-300">P&L %</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-gray-400 dark:text-gray-500">
                        No open positions
                      </td>
                    </tr>
                  ) : (
                    positions.map((position) => {
                      const pnl = (position.currentPrice - position.avgEntryPrice) * position.quantity;
                      const pnlPercent =
                        ((position.currentPrice - position.avgEntryPrice) / position.avgEntryPrice) * 100;

                      return (
                        <tr key={position.id} className="border-b border-gray-200 dark:border-dark-700">
                          <td className="py-3 px-2 font-medium text-gray-900 dark:text-white">
                            {position.symbol}
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                position.side === 'long'
                                  ? 'bg-green-900 text-green-300'
                                  : 'bg-red-900 text-red-300'
                              }`}
                            >
                              {position.side.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right text-gray-900 dark:text-white">
                            {formatNumber(position.quantity)}
                          </td>
                          <td className="py-3 px-2 text-right text-gray-900 dark:text-white">
                            {formatCurrency(position.avgEntryPrice)}
                          </td>
                          <td className="py-3 px-2 text-right text-gray-900 dark:text-white">
                            {formatCurrency(position.currentPrice)}
                          </td>
                          <td
                            className={`py-3 px-2 text-right font-semibold ${
                              pnl >= 0 ? 'text-green-500' : 'text-red-500'
                            }`}
                          >
                            {formatCurrency(pnl)}
                          </td>
                          <td
                            className={`py-3 px-2 text-right font-semibold ${
                              pnlPercent >= 0 ? 'text-green-500' : 'text-red-500'
                            }`}
                          >
                            {pnlPercent >= 0 ? '+' : ''}
                            {pnlPercent.toFixed(2)}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {portfolios.length === 0 && (
        <div className="bg-white dark:bg-dark-800 p-12 rounded-lg border border-gray-200 dark:border-dark-700 text-center">
          <Briefcase className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">No Portfolios Yet</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Create your first portfolio to start trading
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
          >
            Create Portfolio
          </button>
        </div>
      )}

      {/* Create Portfolio Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
              Create New Portfolio
            </h2>
            <form onSubmit={handleCreatePortfolio} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Portfolio Name *
                </label>
                <input
                  type="text"
                  value={newPortfolio.name}
                  onChange={(e) => setNewPortfolio({ ...newPortfolio, name: e.target.value })}
                  placeholder="e.g., My Trading Portfolio"
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Type *
                </label>
                <select
                  value={newPortfolio.type}
                  onChange={(e) => setNewPortfolio({ ...newPortfolio, type: e.target.value as 'paper' | 'live' })}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                >
                  <option value="paper">Paper Trading</option>
                  <option value="live">Live Trading</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Initial Capital (₹) *
                </label>
                <input
                  type="number"
                  value={newPortfolio.initialCapital}
                  onChange={(e) =>
                    setNewPortfolio({ ...newPortfolio, initialCapital: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  required
                  min="1000"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 dark:bg-dark-700 text-gray-700 dark:text-gray-300 rounded-lg font-semibold hover:bg-gray-300 dark:hover:bg-dark-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
