import { useState } from 'react';
import { TradingViewChart } from '../../../components/TradingViewChart';
import { PriceTicker } from '../../../components/PriceTicker';
import { BarChart3, TrendingUp } from 'lucide-react';

const POPULAR_SYMBOLS = [
  'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK',
  'SBIN', 'ITC', 'BHARTIARTL', 'HINDUNILVR', 'LT',
  'KOTAKBANK', 'BAJFINANCE', 'ASIANPAINT', 'MARUTI', 'TITAN'
];

const INTERVALS = [
  { value: '1', label: '1 min' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: '240', label: '4 hour' },
  { value: 'D', label: '1 day' },
  { value: 'W', label: '1 week' },
  { value: 'M', label: '1 month' },
];

const STUDIES = [
  { value: 'RSI@tv-basicstudies', label: 'RSI' },
  { value: 'MASimple@tv-basicstudies', label: 'Moving Average' },
  { value: 'MACD@tv-basicstudies', label: 'MACD' },
  { value: 'BB@tv-basicstudies', label: 'Bollinger Bands' },
  { value: 'Volume@tv-basicstudies', label: 'Volume' },
  { value: 'Stochastic@tv-basicstudies', label: 'Stochastic' },
];

export default function ChartsPage() {
  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE');
  const [interval, setInterval] = useState('D');
  const [selectedStudies, setSelectedStudies] = useState<string[]>([
    'RSI@tv-basicstudies',
    'MASimple@tv-basicstudies',
  ]);
  const [showToolbar, setShowToolbar] = useState(true);

  const toggleStudy = (study: string) => {
    setSelectedStudies(prev =>
      prev.includes(study)
        ? prev.filter(s => s !== study)
        : [...prev, study]
    );
  };

  return (
    <div className="min-h-screen bg-white dark:bg-dark-900">
      {/* Header */}
      <div className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                <BarChart3 className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">Charts</h1>
                <p className="text-sm text-dark-600 dark:text-dark-400">
                  Advanced charting with TradingView
                </p>
              </div>
            </div>
          </div>

          {/* Price Ticker */}
          <PriceTicker symbols={POPULAR_SYMBOLS.slice(0, 5)} />
        </div>
      </div>

      {/* Controls */}
      <div className="p-6 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-800/50">
        <div className="flex flex-wrap items-center gap-4">
          {/* Symbol Selector */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium mb-2">Symbol</label>
            <select
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
              className="input w-full"
            >
              {POPULAR_SYMBOLS.map(symbol => (
                <option key={symbol} value={symbol}>{symbol}</option>
              ))}
            </select>
          </div>

          {/* Interval Selector */}
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium mb-2">Interval</label>
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              className="input w-full"
            >
              {INTERVALS.map(int => (
                <option key={int.value} value={int.value}>{int.label}</option>
              ))}
            </select>
          </div>

          {/* Toolbar Toggle */}
          <div className="flex items-center space-x-2">
            <label className="block text-sm font-medium">Show Toolbar</label>
            <input
              type="checkbox"
              checked={showToolbar}
              onChange={(e) => setShowToolbar(e.target.checked)}
              className="w-4 h-4"
            />
          </div>
        </div>

        {/* Technical Indicators */}
        <div className="mt-4">
          <label className="block text-sm font-medium mb-2">Technical Indicators</label>
          <div className="flex flex-wrap gap-2">
            {STUDIES.map(study => (
              <button
                key={study.value}
                onClick={() => toggleStudy(study.value)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  selectedStudies.includes(study.value)
                    ? 'bg-primary-600 text-white'
                    : 'bg-dark-200 dark:bg-dark-700 text-dark-700 dark:text-dark-300 hover:bg-dark-300 dark:hover:bg-dark-600'
                }`}
              >
                {study.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="p-6">
        <div className="card overflow-hidden" style={{ height: '700px' }}>
          <TradingViewChart
            symbol={selectedSymbol}
            interval={interval}
            autosize={true}
            studies={selectedStudies}
            showToolbar={showToolbar}
          />
        </div>
      </div>

      {/* Quick Stats */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-4">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-8 h-8 text-success" />
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Top Gainer</p>
                <p className="text-lg font-bold">RELIANCE</p>
                <p className="text-sm text-success">+3.45%</p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-8 h-8 text-danger rotate-180" />
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Top Loser</p>
                <p className="text-lg font-bold">ITC</p>
                <p className="text-sm text-danger">-2.15%</p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center space-x-3">
              <BarChart3 className="w-8 h-8 text-primary-600" />
              <div>
                <p className="text-sm text-dark-600 dark:text-dark-400">Most Active</p>
                <p className="text-lg font-bold">TCS</p>
                <p className="text-sm text-dark-500">Vol: 2.5M</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
