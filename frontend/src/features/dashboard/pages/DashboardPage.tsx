import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, Activity } from 'lucide-react';
import { PriceTicker } from '../../../components/PriceTicker';
import { LivePortfolioCard } from '../../../components/LivePortfolioCard';
import { StockChart } from '../../../components/StockChart';
import { dashboardApi, DashboardStats } from '../../../api/dashboard.api';
import { formatCurrency, formatPercentage } from '../../../utils/formatters';

const DashboardPage = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardApi.getStats();
      // apiClient interceptor already unwraps HTTP response → response = {success, data}
      const payload = response as any;
      setStats(payload.data ?? payload);
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Portfolio Value',
      value: formatCurrency(stats?.totalPortfolioValue || 0),
      change: formatPercentage(stats?.totalPnlPercent || 0),
      changeType: (stats?.totalPnlPercent || 0) >= 0 ? 'positive' : 'negative',
      icon: DollarSign,
    },
    {
      title: 'Total P&L',
      value: formatCurrency(stats?.totalPnl || 0),
      change: formatPercentage(stats?.totalPnlPercent || 0),
      changeType: (stats?.totalPnl || 0) >= 0 ? 'positive' : 'negative',
      icon: TrendingUp,
    },
    {
      title: 'Active Strategies',
      value: String(stats?.activeStrategies || 0),
      change: 'Running',
      changeType: 'neutral' as const,
      icon: Activity,
    },
    {
      title: 'Win Rate',
      value: formatPercentage(stats?.winRate || 0),
      change: 'Overall',
      changeType: 'neutral' as const,
      icon: TrendingUp,
    },
  ];

  const popularSymbols = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-dark-600 dark:text-dark-400">
          Welcome back! Here's your trading overview.
        </p>
        {stats && stats.recentTrades.length === 0 && (
          <div className="mt-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              📊 Showing backtest data. Create a portfolio and start trading to see live data here.
            </p>
          </div>
        )}
      </div>

      {/* Real-time Price Ticker */}
      <PriceTicker symbols={popularSymbols} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="stat-card">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                <stat.icon className="w-6 h-6 text-primary-600" />
              </div>
              <span
                className={`text-sm font-medium ${stat.changeType === 'positive'
                  ? 'text-success'
                  : stat.changeType === 'negative'
                    ? 'text-danger'
                    : 'text-dark-600 dark:text-dark-400'
                  }`}
              >
                {stat.change}
              </span>
            </div>
            <h3 className="text-2xl font-bold mb-1">{stat.value}</h3>
            <p className="text-sm text-dark-600 dark:text-dark-400">{stat.title}</p>
          </div>
        ))}
      </div>

      {/* NIFTY 50 Chart */}
      <StockChart symbol="NIFTY" interval="1d" height={480} showVolume={true} />

      {/* Charts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Portfolio Card */}
        <LivePortfolioCard portfolioId="default" />

        {/* Recent Trades */}
        <div className="card p-6">
          <h2 className="text-xl font-bold mb-4">Recent Trades</h2>
          <div className="space-y-3">
            {!stats?.recentTrades || stats.recentTrades.length === 0 ? (
              <p className="text-center py-8 text-gray-400 dark:text-gray-500">
                No trades yet. Start trading to see your activity here.
              </p>
            ) : (
              stats.recentTrades.map((trade) => (
                <div
                  key={trade.id}
                  className="flex items-center justify-between p-3 bg-dark-50 dark:bg-dark-900 rounded-lg"
                >
                  <div>
                    <p className="font-medium">{trade.symbol}</p>
                    <p className="text-sm text-dark-500">
                      {trade.side} • {trade.quantity} shares
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-medium ${trade.pnl >= 0 ? 'text-success' : 'text-danger'}`}>
                      {formatCurrency(trade.pnl)}
                    </p>
                    <p className="text-sm text-dark-500">
                      {new Date(trade.executedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Active Strategies */}
      <div className="card p-6">
        <h2 className="text-xl font-bold mb-4">Active Strategies</h2>
        {!stats?.activeStrategiesList || stats.activeStrategiesList.length === 0 ? (
          <p className="text-center py-8 text-gray-400 dark:text-gray-500">
            No active strategies. Create and activate strategies to see them here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Strategy Name</th>
                  <th>Status</th>
                  <th>Symbols</th>
                  <th>P&L</th>
                  <th>Win Rate</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {stats.activeStrategiesList.map((strategy) => (
                  <tr key={strategy.id}>
                    <td className="font-medium">{strategy.name}</td>
                    <td>
                      <span className="badge badge-success">
                        {strategy.status}
                      </span>
                    </td>
                    <td>{strategy.symbols.join(', ')}</td>
                    <td
                      className={`font-medium ${strategy.pnl >= 0 ? 'text-success' : 'text-danger'
                        }`}
                    >
                      {formatCurrency(strategy.pnl)}
                    </td>
                    <td>{formatPercentage(strategy.winRate)}</td>
                    <td>{strategy.totalTrades}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
