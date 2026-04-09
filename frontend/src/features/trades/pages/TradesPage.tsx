import { useState, useEffect } from 'react';
import { Filter, Download } from 'lucide-react';
import { tradesApi } from '../../../api/trades.api';
import { portfoliosApi } from '../../../api/portfolios.api';
import { formatCurrency, formatNumber } from '../../../utils/formatters';

const TradesPage = () => {
  const [trades, setTrades] = useState<any[]>([]);
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    portfolioId: '',
    symbol: '',
    side: '',
  });

  useEffect(() => {
    loadPortfolios();
    loadTrades();
    loadStatistics();
  }, []);

  useEffect(() => {
    loadTrades();
    loadStatistics();
  }, [filters]);

  const loadPortfolios = async () => {
    try {
      const response = await portfoliosApi.getAll() as any;
      setPortfolios(response.data || []);
    } catch (error) {
      console.error('Failed to load portfolios:', error);
      setPortfolios([]);
    }
  };

  const loadTrades = async () => {
    try {
      const response = await tradesApi.getAll(filters) as any;
      setTrades(response.data || []);
    } catch (error) {
      console.error('Failed to load trades:', error);
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const response = await tradesApi.getStatistics(filters.portfolioId) as any;
      setStatistics(response.data || null);
    } catch (error) {
      console.error('Failed to load statistics:', error);
      setStatistics(null);
    }
  };

  const handleExport = () => {
    const headers = ['Date', 'Symbol', 'Side', 'Quantity', 'Price', 'Commission', 'P&L'];
    const rows = trades.map(trade => [
      new Date(trade.executedAt).toLocaleDateString(),
      trade.symbol,
      trade.side,
      trade.quantity,
      trade.price,
      trade.commission,
      trade.pnl || 0,
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trades_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Trade History</h1>
          <p className="text-gray-600 dark:text-gray-400">View and analyze your trading history</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
        >
          <Download className="w-5 h-5" />
          <span>Export CSV</span>
        </button>
      </div>

      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Trades</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{statistics.totalTrades}</p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Buy Trades</p>
            <p className="text-2xl font-bold text-green-600">{statistics.buyTrades}</p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Sell Trades</p>
            <p className="text-2xl font-bold text-red-600">{statistics.sellTrades}</p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Volume</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(statistics.totalVolume)}</p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Commission</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(statistics.totalCommission)}</p>
          </div>
          <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Avg Trade Size</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(statistics.avgTradeSize)}</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-dark-800 p-4 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
        <div className="flex items-center space-x-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={filters.portfolioId}
            onChange={(e) => setFilters({ ...filters, portfolioId: e.target.value })}
            className="px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
          >
            <option value="">All Portfolios</option>
            {portfolios.map((portfolio) => (
              <option key={portfolio.id} value={portfolio.id}>{portfolio.name}</option>
            ))}
          </select>

          <input
            type="text"
            value={filters.symbol}
            onChange={(e) => setFilters({ ...filters, symbol: e.target.value.toUpperCase() })}
            placeholder="Filter by symbol"
            className="px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
          />

          <select
            value={filters.side}
            onChange={(e) => setFilters({ ...filters, side: e.target.value })}
            className="px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
          >
            <option value="">All Sides</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>

          {(filters.portfolioId || filters.symbol || filters.side) && (
            <button
              onClick={() => setFilters({ portfolioId: '', symbol: '', side: '' })}
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-dark-800 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-dark-900">
              <tr className="border-b border-gray-200 dark:border-dark-700">
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Date & Time</th>
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Symbol</th>
                <th className="text-left py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Side</th>
                <th className="text-right py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Quantity</th>
                <th className="text-right py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Price</th>
                <th className="text-right py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Value</th>
                <th className="text-right py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">Commission</th>
                <th className="text-right py-3 px-4 text-gray-700 dark:text-gray-300 font-semibold">P&L</th>
              </tr>
            </thead>
            <tbody>
              {trades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400 dark:text-gray-500">No trades found</td>
                </tr>
              ) : (
                trades.map((trade) => (
                  <tr key={trade.id} className="border-b border-gray-200 dark:border-dark-700 hover:bg-gray-50 dark:hover:bg-dark-900">
                    <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">
                      {new Date(trade.executedAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{trade.symbol}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        trade.side === 'buy'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                      }`}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-gray-900 dark:text-white">{formatNumber(trade.quantity)}</td>
                    <td className="py-3 px-4 text-right text-gray-900 dark:text-white">{formatCurrency(trade.price)}</td>
                    <td className="py-3 px-4 text-right text-gray-900 dark:text-white">
                      {formatCurrency(Number(trade.quantity) * Number(trade.price))}
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">{formatCurrency(trade.commission)}</td>
                    <td className={`py-3 px-4 text-right font-semibold ${
                      trade.pnl && Number(trade.pnl) >= 0 ? 'text-green-600' : 'text-red-600'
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
    </div>
  );
};

export default TradesPage;
