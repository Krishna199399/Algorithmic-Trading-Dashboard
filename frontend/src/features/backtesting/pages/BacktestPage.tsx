import { useState, useEffect } from 'react';
import { Play } from 'lucide-react';
import { strategiesApi } from '../../../api/strategies.api';
import { backtestsApi, CreateBacktestDto } from '../../../api/backtests.api';
import { formatCurrency, formatPercentage } from '../../../utils/formatters';

export default function BacktestPage() {
  const [strategies, setStrategies] = useState<any[]>([]);
  const [backtests, setBacktests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedBacktest, setSelectedBacktest] = useState<any>(null);

  const [form, setForm] = useState<CreateBacktestDto>({
    strategyId: '',
    name: '',
    symbols: [],
    startDate: '',
    endDate: '',
    initialCapital: 100000,
  });

  useEffect(() => {
    loadStrategies();
    loadBacktests();
  }, []);

  const loadStrategies = async () => {
    try {
      const response = await strategiesApi.getAll() as any;
      setStrategies(response.data || []);
    } catch (error) {
      console.error('Failed to load strategies:', error);
      setStrategies([]);
    }
  };

  const loadBacktests = async () => {
    try {
      const response = await backtestsApi.getAll() as any;
      setBacktests(response.data || []);
    } catch (error) {
      console.error('Failed to load backtests:', error);
      setBacktests([]);
    }
  };

  const handleRunBacktest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.strategyId) {
      alert('Please select a strategy');
      return;
    }

    setLoading(true);
    try {
      await backtestsApi.create(form);
      alert('Backtest started successfully!');
      setForm({
        strategyId: '',
        name: '',
        symbols: [],
        startDate: '',
        endDate: '',
        initialCapital: 100000,
      });
      loadBacktests();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to start backtest');
    } finally {
      setLoading(false);
    }
  };

  const handleStrategyChange = (strategyId: string) => {
    const strategy = strategies.find(s => s.id === strategyId);
    setForm({
      ...form,
      strategyId,
      symbols: strategy?.symbols || [],
      name: `Backtest - ${strategy?.name || ''}`,
    });
  };

  const handleViewDetails = async (backtestId: string) => {
    try {
      const response = await backtestsApi.getOne(backtestId) as any;
      setSelectedBacktest(response.data || null);
    } catch (error) {
      console.error('Failed to load backtest details:', error);
      setSelectedBacktest(null);
    }
  };

  return (
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Backtesting</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Test your strategies with historical data
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Backtest Form */}
        <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Run New Backtest</h2>
          <form onSubmit={handleRunBacktest} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Strategy *
              </label>
              <select
                value={form.strategyId}
                onChange={(e) => handleStrategyChange(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                required
              >
                <option value="">Select Strategy</option>
                {strategies.map((strategy) => (
                  <option key={strategy.id} value={strategy.id}>
                    {strategy.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Backtest Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Optional name"
                className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Start Date *
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                End Date *
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Initial Capital (₹) *
              </label>
              <input
                type="number"
                value={form.initialCapital}
                onChange={(e) => setForm({ ...form, initialCapital: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                required
                min="1000"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold disabled:opacity-50"
            >
              <Play className="w-5 h-5" />
              <span>{loading ? 'Running...' : 'Run Backtest'}</span>
            </button>
          </form>
        </div>

        {/* Backtest Results */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Recent Backtests</h2>
            <div className="space-y-3">
              {backtests.length === 0 ? (
                <p className="text-center py-8 text-gray-400 dark:text-gray-500">
                  No backtests yet. Run your first backtest!
                </p>
              ) : (
                backtests.map((backtest) => (
                  <div
                    key={backtest.id}
                    onClick={() => handleViewDetails(backtest.id)}
                    className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg border border-gray-200 dark:border-dark-700 hover:border-primary-500 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {backtest.name || backtest.strategy?.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {backtest.symbols?.join(', ')}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          backtest.status === 'completed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                            : backtest.status === 'running'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {backtest.status}
                      </span>
                    </div>

                    {backtest.results && (
                      <div className="grid grid-cols-4 gap-4 mt-3">
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Total Return</p>
                          <p
                            className={`font-semibold ${
                              Number(backtest.results.totalReturn) >= 0
                                ? 'text-green-600 dark:text-green-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {formatPercentage(Number(backtest.results.totalReturn))}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Win Rate</p>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {formatPercentage(Number(backtest.results.winRate))}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Trades</p>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {backtest.results.totalTrades}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Sharpe</p>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {Number(backtest.results.sharpeRatio).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Detailed Results */}
          {selectedBacktest && selectedBacktest.results && (
            <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
              <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                Backtest Details
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Return</p>
                  <p
                    className={`text-2xl font-bold ${
                      Number(selectedBacktest.results.totalReturn) >= 0
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {formatPercentage(Number(selectedBacktest.results.totalReturn))}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total P&L</p>
                  <p
                    className={`text-2xl font-bold ${
                      Number(selectedBacktest.results.totalPnl) >= 0
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {formatCurrency(Number(selectedBacktest.results.totalPnl))}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Win Rate</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {formatPercentage(Number(selectedBacktest.results.winRate))}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Trades</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {selectedBacktest.results.totalTrades}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Winning Trades</p>
                  <p className="text-2xl font-bold text-green-600">
                    {selectedBacktest.results.winningTrades}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Losing Trades</p>
                  <p className="text-2xl font-bold text-red-600">
                    {selectedBacktest.results.losingTrades}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Sharpe Ratio</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {Number(selectedBacktest.results.sharpeRatio).toFixed(2)}
                  </p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-dark-900 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Max Drawdown</p>
                  <p className="text-2xl font-bold text-red-600">
                    {formatPercentage(Number(selectedBacktest.results.maxDrawdown))}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
