import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { liveTradingApi } from '../../../api/live-trading.api';
import { Shield, TrendingUp, AlertTriangle, PieChart } from 'lucide-react';

interface RiskMetricsProps {
  portfolioId: string;
  refreshKey: number;
}

export default function RiskMetrics({ portfolioId, refreshKey }: RiskMetricsProps) {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, [portfolioId, refreshKey]);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const response = await liveTradingApi.getRiskMetrics(portfolioId);
      setMetrics(response.data.data || null);
    } catch (error: any) {
      console.error('Failed to load risk metrics:', error);
      setMetrics(null);
      // Don't show error toast if it's just empty data
      if (error.response?.status !== 404) {
        toast.error('Failed to load risk metrics');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const getRiskLevel = (score: number) => {
    if (score < 30) return { label: 'Low', color: 'text-green-600', bg: 'bg-green-100 dark:bg-green-900' };
    if (score < 60) return { label: 'Medium', color: 'text-yellow-600', bg: 'bg-yellow-100 dark:bg-yellow-900' };
    return { label: 'High', color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-900' };
  };

  const riskLevel = getRiskLevel(metrics.riskScore);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
        Risk Metrics
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {/* Portfolio Value */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Portfolio Value
            </p>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            ₹{metrics.portfolioValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Available: ₹{metrics.availableBalance.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
        </div>

        {/* Total P&L */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Total P&L
            </p>
          </div>
          <p
            className={`text-2xl font-bold ${
              metrics.totalPnl >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {metrics.totalPnl >= 0 ? '+' : ''}₹{metrics.totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p
            className={`text-xs mt-1 ${
              metrics.totalPnlPercentage >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {metrics.totalPnlPercentage >= 0 ? '+' : ''}{metrics.totalPnlPercentage.toFixed(2)}%
          </p>
        </div>

        {/* Risk Score */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <Shield className={`w-5 h-5 ${riskLevel.color}`} />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Risk Score
            </p>
          </div>
          <div className="flex items-baseline space-x-2">
            <p className={`text-2xl font-bold ${riskLevel.color}`}>
              {metrics.riskScore}
            </p>
            <span className={`px-2 py-1 rounded text-xs font-medium ${riskLevel.bg} ${riskLevel.color}`}>
              {riskLevel.label}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Out of 100
          </p>
        </div>

        {/* Concentration */}
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <PieChart className="w-5 h-5 text-purple-600" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Max Concentration
            </p>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {metrics.maxConcentration}%
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {metrics.positionCount} positions
          </p>
        </div>
      </div>

      {/* Risk Warning */}
      {metrics.riskScore > 60 && (
        <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-800 dark:text-red-200">
                High Risk Alert
              </p>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                Your portfolio has high concentration risk. Consider diversifying your positions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Positions */}
      {metrics.topPositions && metrics.topPositions.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
            Top Positions by Concentration
          </h4>
          <div className="space-y-2">
            {metrics.topPositions.slice(0, 3).map((position: any, index: number) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <span className="font-medium text-gray-900 dark:text-white">
                  {position.symbol}
                </span>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {position.concentration.toFixed(1)}%
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      position.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {position.pnl >= 0 ? '+' : ''}₹{position.pnl.toFixed(0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
