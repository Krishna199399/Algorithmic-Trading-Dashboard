import { useMarketData } from '../hooks/useMarketData';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

interface PriceTickerProps {
  symbols?: string[];
  className?: string;
}

const DEFAULT_SYMBOLS = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK'];

export const PriceTicker = ({ symbols = DEFAULT_SYMBOLS, className = '' }: PriceTickerProps) => {
  const { marketData, loading, connected } = useMarketData(symbols);

  if (loading) {
    return (
      <div className={`flex items-center space-x-4 ${className}`}>
        <div className="animate-pulse flex space-x-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center space-x-2">
              <div className="h-4 w-16 bg-dark-200 dark:bg-dark-700 rounded"></div>
              <div className="h-4 w-20 bg-dark-200 dark:bg-dark-700 rounded"></div>
              <div className="h-4 w-12 bg-dark-200 dark:bg-dark-700 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Connection Status Indicator */}
      {!connected && (
        <div className="absolute -top-1 -right-1 z-10">
          <span className="flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-warning opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-warning"></span>
          </span>
        </div>
      )}

      {/* Ticker Container */}
      <div className="flex items-center space-x-6 overflow-x-auto py-2 scrollbar-hide">
        {marketData.length === 0 ? (
          <div className="text-sm text-dark-500">No market data available</div>
        ) : (
          marketData.map((data) => {
            const isPositive = data.change >= 0;
            const isNeutral = data.change === 0;

            return (
              <div
                key={data.symbol}
                className="flex items-center space-x-3 min-w-fit px-3 py-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-800 transition-colors cursor-pointer"
              >
                {/* Symbol */}
                <span className="font-semibold text-sm text-dark-900 dark:text-white">
                  {data.symbol}
                </span>

                {/* Price */}
                <span className="text-lg font-bold text-dark-900 dark:text-white">
                  {formatCurrency(data.price)}
                </span>

                {/* Change */}
                <div
                  className={`flex items-center space-x-1 text-sm font-medium ${
                    isNeutral
                      ? 'text-dark-500'
                      : isPositive
                      ? 'text-success'
                      : 'text-danger'
                  }`}
                >
                  {isNeutral ? (
                    <Minus className="w-4 h-4" />
                  ) : isPositive ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  <span>
                    {isPositive && '+'}
                    {data.changePercent.toFixed(2)}%
                  </span>
                </div>

                {/* Volume (optional) */}
                <span className="text-xs text-dark-500">
                  Vol: {(data.volume / 1000).toFixed(0)}K
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Live Indicator */}
      {connected && marketData.length > 0 && (
        <div className="absolute top-2 right-2 flex items-center space-x-1 text-xs text-success">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
          </span>
          <span className="font-medium">LIVE</span>
        </div>
      )}
    </div>
  );
};

// Compact version for header
export const CompactPriceTicker = ({ symbols = ['RELIANCE', 'TCS', 'INFY'] }: PriceTickerProps) => {
  const { marketData } = useMarketData(symbols);

  return (
    <div className="flex items-center space-x-4">
      {marketData.slice(0, 3).map((data) => {
        const isPositive = data.change >= 0;
        return (
          <div key={data.symbol} className="flex items-center space-x-2 text-sm">
            <span className="font-medium">{data.symbol}</span>
            <span className="font-semibold">{formatCurrency(data.price)}</span>
            <span className={isPositive ? 'text-success' : 'text-danger'}>
              {isPositive ? '+' : ''}
              {data.changePercent.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
};
