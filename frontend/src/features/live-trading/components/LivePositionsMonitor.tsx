import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { liveTradingApi } from '../../../api/live-trading.api';
import { TrendingUp, TrendingDown, X } from 'lucide-react';

interface LivePositionsMonitorProps {
  portfolioId: string;
  refreshKey: number;
  onPositionClosed: () => void;
}

export default function LivePositionsMonitor({
  portfolioId,
  refreshKey,
  onPositionClosed,
}: LivePositionsMonitorProps) {
  const [positions, setPositions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPositions();

    // Auto-refresh every 30 seconds
    const interval = setInterval(loadPositions, 30000);
    return () => clearInterval(interval);
  }, [portfolioId, refreshKey]);

  const loadPositions = async () => {
    try {
      setLoading(true);
      const response = await liveTradingApi.getPositions();
      setPositions(response.data || []);
    } catch (error: any) {
      console.error('Failed to load positions:', error);
      setPositions([]);
      // Don't show error toast if it's just empty data
      if (error.response?.status !== 404) {
        toast.error('Failed to load positions');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClosePosition = async (positionId: string, symbol: string) => {
    if (!confirm(`Are you sure you want to close position in ${symbol}?`)) return;

    try {
      await liveTradingApi.closePosition(positionId);
      toast.success('Position closed successfully');
      onPositionClosed();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to close position');
    }
  };

  const totalPnl = (positions || []).reduce((sum, pos) => sum + (pos.pnl || 0), 0);
  const totalInvested = (positions || []).reduce((sum, pos) => sum + (pos.investedValue || 0), 0);
  const totalCurrent = (positions || []).reduce((sum, pos) => sum + (pos.currentValue || 0), 0);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Live Positions
          </h3>
          <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium">
            {positions.length} Open
          </span>
        </div>

        {/* Summary */}
        {positions.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Invested</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                ₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Current</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                ₹{totalCurrent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total P&L</p>
              <p
                className={`text-lg font-semibold ${totalPnl >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
              >
                {totalPnl >= 0 ? '+' : ''}₹{totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : positions.length === 0 ? (
          <div className="text-center py-8">
            <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No open positions</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    Symbol
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    Qty
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    Avg Price
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    LTP
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    P&L
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    P&L %
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {positions.map((position) => (
                  <tr
                    key={position.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {position.symbol}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                      {position.quantity}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                      ₹{position.averagePrice.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-900 dark:text-white">
                      ₹{position.currentPrice.toFixed(2)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium ${position.pnl >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                    >
                      {position.pnl >= 0 ? '+' : ''}₹{position.pnl.toFixed(2)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium ${position.pnlPercentage >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                    >
                      <div className="flex items-center justify-end space-x-1">
                        {position.pnlPercentage >= 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span>
                          {position.pnlPercentage >= 0 ? '+' : ''}
                          {position.pnlPercentage.toFixed(2)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleClosePosition(position.id, position.symbol)}
                        className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        title="Close Position"
                      >
                        <X className="w-4 h-4 text-red-600" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
