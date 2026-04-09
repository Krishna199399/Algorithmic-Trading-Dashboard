import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { useWebSocket } from '../hooks/useWebSocket';
import { formatCurrency } from '../utils/formatters';

interface PortfolioData {
  id: string;
  name: string;
  currentCapital: number;
  initialCapital: number;
  totalPnl: number;
  totalReturn: number;
  openPositions: number;
  todayPnl?: number;
}

interface LivePortfolioCardProps {
  portfolioId: string;
  initialData?: PortfolioData;
}

export const LivePortfolioCard = ({ portfolioId, initialData }: LivePortfolioCardProps) => {
  const { connected, on, off, subscribeToPortfolio } = useWebSocket();
  const [portfolioData, setPortfolioData] = useState<PortfolioData | null>(initialData || null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (!connected || !portfolioId) return;

    // Subscribe to portfolio updates
    subscribeToPortfolio(portfolioId);

    // Listen for updates
    const handleUpdate = (data: any) => {
      if (data.portfolioId === portfolioId) {
        setIsUpdating(true);
        setPortfolioData(prev => ({
          ...prev,
          ...data,
        } as PortfolioData));
        
        // Remove update indicator after animation
        setTimeout(() => setIsUpdating(false), 1000);
      }
    };

    on('portfolio:update', handleUpdate);

    return () => {
      off('portfolio:update', handleUpdate);
    };
  }, [connected, portfolioId, subscribeToPortfolio, on, off]);

  if (!portfolioData) {
    return (
      <div className="card p-6 animate-pulse">
        <div className="h-4 bg-dark-200 dark:bg-dark-700 rounded w-1/3 mb-4"></div>
        <div className="h-8 bg-dark-200 dark:bg-dark-700 rounded w-1/2 mb-2"></div>
        <div className="h-4 bg-dark-200 dark:bg-dark-700 rounded w-1/4"></div>
      </div>
    );
  }

  const isProfit = portfolioData.totalPnl >= 0;
  const returnPercent = portfolioData.totalReturn || 0;

  return (
    <div className={`card p-6 transition-all duration-300 ${
      isUpdating ? 'ring-2 ring-primary-500 shadow-lg' : ''
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold">{portfolioData.name}</h3>
          <p className="text-sm text-dark-500">Portfolio ID: {portfolioData.id.slice(0, 8)}...</p>
        </div>
        {connected && (
          <div className="flex items-center space-x-1 text-xs text-success">
            <Activity className="w-4 h-4" />
            <span>LIVE</span>
          </div>
        )}
      </div>

      {/* Current Capital */}
      <div className="mb-4">
        <p className="text-sm text-dark-600 dark:text-dark-400 mb-1">Current Capital</p>
        <p className="text-3xl font-bold">
          {formatCurrency(portfolioData.currentCapital)}
        </p>
      </div>

      {/* P&L and Return */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-dark-600 dark:text-dark-400 mb-1">Total P&L</p>
          <div className={`flex items-center space-x-1 ${
            isProfit ? 'text-success' : 'text-danger'
          }`}>
            {isProfit ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-xl font-bold">
              {formatCurrency(Math.abs(portfolioData.totalPnl))}
            </span>
          </div>
        </div>

        <div>
          <p className="text-sm text-dark-600 dark:text-dark-400 mb-1">Return</p>
          <div className={`flex items-center space-x-1 ${
            returnPercent >= 0 ? 'text-success' : 'text-danger'
          }`}>
            <span className="text-xl font-bold">
              {returnPercent >= 0 ? '+' : ''}
              {returnPercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* Today's P&L (if available) */}
      {portfolioData.todayPnl !== undefined && (
        <div className="mb-4 p-3 bg-dark-50 dark:bg-dark-800 rounded-lg">
          <p className="text-sm text-dark-600 dark:text-dark-400 mb-1">Today's P&L</p>
          <p className={`text-lg font-semibold ${
            portfolioData.todayPnl >= 0 ? 'text-success' : 'text-danger'
          }`}>
            {portfolioData.todayPnl >= 0 ? '+' : ''}
            {formatCurrency(portfolioData.todayPnl)}
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-dark-200 dark:border-dark-700">
        <div>
          <p className="text-xs text-dark-500">Initial Capital</p>
          <p className="font-semibold">{formatCurrency(portfolioData.initialCapital)}</p>
        </div>
        <div>
          <p className="text-xs text-dark-500">Open Positions</p>
          <p className="font-semibold">{portfolioData.openPositions}</p>
        </div>
      </div>

      {/* Update Indicator */}
      {isUpdating && (
        <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-primary-600">
          <div className="w-2 h-2 bg-primary-600 rounded-full animate-pulse"></div>
          <span>Updated</span>
        </div>
      )}
    </div>
  );
};

// Compact version for dashboard
export const CompactLivePortfolio = ({ portfolioId, initialData }: LivePortfolioCardProps) => {
  const { connected, on, off, subscribeToPortfolio } = useWebSocket();
  const [portfolioData, setPortfolioData] = useState<PortfolioData | null>(initialData || null);

  useEffect(() => {
    if (!connected || !portfolioId) return;

    subscribeToPortfolio(portfolioId);

    const handleUpdate = (data: any) => {
      if (data.portfolioId === portfolioId) {
        setPortfolioData(prev => ({ ...prev, ...data } as PortfolioData));
      }
    };

    on('portfolio:update', handleUpdate);
    return () => off('portfolio:update', handleUpdate);
  }, [connected, portfolioId, subscribeToPortfolio, on, off]);

  if (!portfolioData) return null;

  const isProfit = portfolioData.totalPnl >= 0;

  return (
    <div className="flex items-center justify-between p-4 bg-dark-50 dark:bg-dark-800 rounded-lg">
      <div>
        <p className="text-sm text-dark-600 dark:text-dark-400">{portfolioData.name}</p>
        <p className="text-xl font-bold">{formatCurrency(portfolioData.currentCapital)}</p>
      </div>
      <div className={`text-right ${isProfit ? 'text-success' : 'text-danger'}`}>
        <p className="text-sm">P&L</p>
        <p className="text-lg font-bold">
          {isProfit ? '+' : ''}
          {formatCurrency(portfolioData.totalPnl)}
        </p>
      </div>
    </div>
  );
};
