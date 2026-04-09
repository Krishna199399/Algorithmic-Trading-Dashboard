import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { liveTradingApi } from '../../../api/live-trading.api';
import { TrendingUp, TrendingDown, Eye } from 'lucide-react';

interface MarketWatchProps {
  refreshKey: number;
}

export default function MarketWatch({ refreshKey }: MarketWatchProps) {
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWatchlist();
    
    // Auto-refresh every 60 seconds
    const interval = setInterval(loadWatchlist, 60000);
    return () => clearInterval(interval);
  }, [refreshKey]);

  const loadWatchlist = async () => {
    try {
      setLoading(true);
      const response = await liveTradingApi.getWatchlist();
      setWatchlist(response.data.data || []);
    } catch (error: any) {
      console.error('Failed to load watchlist:', error);
      setWatchlist([]);
      // Don't show error toast if it's just empty data
      if (error.response?.status !== 404) {
        toast.error('Failed to load watchlist');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Eye className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Market Watch
            </h3>
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Live Prices
          </span>
        </div>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : watchlist.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">No symbols in watchlist</p>
          </div>
        ) : (
          <div className="space-y-3">
            {watchlist.map((item) => (
              <div
                key={item.symbol}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {item.symbol.replace('.NS', '')}
                  </span>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      ₹{item.price.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div
                    className={`flex items-center space-x-1 ${
                      item.changePercent >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {item.changePercent >= 0 ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    <span className="font-medium">
                      {item.changePercent >= 0 ? '+' : ''}
                      {item.changePercent.toFixed(2)}%
                    </span>
                  </div>
                  <span className="text-gray-600 dark:text-gray-400">
                    Vol: {(item.volume / 1000).toFixed(0)}K
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>H: ₹{item.high.toFixed(2)}</span>
                  <span>L: ₹{item.low.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
