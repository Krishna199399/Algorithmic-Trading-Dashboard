import { useState, useEffect, useRef } from 'react';
import {
  Activity, RefreshCw, Wifi, WifiOff,
  TrendingUp, TrendingDown, BarChart2,
} from 'lucide-react';
import QuickOrderPanel from '../components/QuickOrderPanel';
import LiveOrderBook from '../components/LiveOrderBook';
import LivePositionsTable from '../components/LivePositionsTable';
import { liveTradingApi } from '../../../api/live-trading.api';

// ─── Watchlist ticker strip ───────────────────────────────────────────────────
function WatchlistStrip({ items }: { items: any[] }) {
  if (!items.length) return null;
  return (
    <div className="flex gap-6 overflow-x-auto pb-1 scrollbar-hide">
      {items.map(item => {
        const up = item.changePercent >= 0;
        return (
          <div key={item.symbol} className="flex-shrink-0 flex items-center gap-2 bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-700">
            <span className="text-xs font-bold text-white">{item.symbol}</span>
            <span className="text-xs font-mono text-white">₹{item.ltp?.toFixed(2)}</span>
            <span className={`text-xs font-mono flex items-center gap-0.5 ${up ? 'text-green-400' : 'text-red-400'}`}>
              {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {up ? '+' : ''}{item.changePercent?.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Simulated mini chart placeholder ────────────────────────────────────────
function ChartPanel({ symbol }: { symbol: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;

    // Draw background
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);

    // Generate fake OHLCV candles
    const n = 60;
    const candleW = (w - 40) / n;
    let price = 2450 + Math.random() * 200;

    // Grid lines
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 5; i++) {
      const y = (h / 5) * i + 20;
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(w - 4, y); ctx.stroke();
    }

    // Candles
    for (let i = 0; i < n; i++) {
      const open = price;
      const close = price + (Math.random() - 0.48) * 30;
      const high = Math.max(open, close) + Math.random() * 10;
      const low = Math.min(open, close) - Math.random() * 10;
      price = close;

      const priceRange = 400;
      const toY = (p: number) => h - 20 - ((p - 2300) / priceRange) * (h - 40);

      const x = 44 + i * candleW;
      const isUp = close >= open;
      const color = isUp ? '#22c55e' : '#ef4444';

      // Wick
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + candleW / 2, toY(high));
      ctx.lineTo(x + candleW / 2, toY(low));
      ctx.stroke();

      // Body
      ctx.fillStyle = color;
      const bodyTop = toY(Math.max(open, close));
      const bodyH = Math.max(1, Math.abs(toY(open) - toY(close)));
      ctx.fillRect(x + 1, bodyTop, candleW - 2, bodyH);
    }

    // Price labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i < 5; i++) {
      const p = 2300 + (i * 400) / 5;
      const y = h - 20 - (i / 5) * (h - 40);
      ctx.fillText(`₹${p.toFixed(0)}`, 36, y + 3);
    }
  }, [symbol]);

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-700 overflow-hidden flex flex-col">
      <div className="px-4 py-2.5 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BarChart2 className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-semibold text-white">{symbol}</span>
          <span className="text-xs text-gray-500">1D · NSE · SIMULATION</span>
        </div>
        <div className="flex items-center gap-2">
          {['1m', '5m', '15m', '1H', '1D'].map(tf => (
            <button key={tf}
              className={`text-xs px-2 py-0.5 rounded transition-colors ${tf === '1D' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}>
              {tf}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 relative min-h-0">
        <canvas ref={canvasRef} className="w-full h-full block" style={{ minHeight: 260 }} />
      </div>
    </div>
  );
}

// ─── P&L summary strip ────────────────────────────────────────────────────────
function PnlSummary({ metrics }: { metrics: any }) {
  if (!metrics) return null;
  const pnlUp = (metrics.totalPnl || 0) >= 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        {
          label: 'Total P&L', value: `${pnlUp ? '+' : ''}₹${(metrics.totalPnl || 0).toFixed(2)}`,
          sub: `${pnlUp ? '+' : ''}${(metrics.totalPnlPercentage || 0).toFixed(2)}%`, color: pnlUp ? 'text-green-400' : 'text-red-400'
        },
        { label: 'Open Positions', value: metrics.positionCount || 0, sub: 'active', color: 'text-white' },
        { label: 'Portfolio Value', value: `₹${(metrics.portfolioValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, sub: 'total', color: 'text-white' },
        { label: 'Risk Score', value: `${metrics.riskScore || 0}/100`, sub: metrics.riskScore > 60 ? '⚠️ HIGH' : '✅ OK', color: metrics.riskScore > 60 ? 'text-yellow-400' : 'text-green-400' },
      ].map(card => (
        <div key={card.label} className="bg-gray-800 rounded-xl border border-gray-700 px-4 py-3">
          <p className="text-xs text-gray-400 mb-1">{card.label}</p>
          <p className={`text-lg font-bold font-mono ${card.color}`}>{card.value}</p>
          <p className="text-xs text-gray-500">{card.sub}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function LiveTradingPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE');
  const [wsConnected] = useState(true); // simulation always "connected"

  useEffect(() => {
    const load = async () => {
      try {
        const [wl, rm] = await Promise.all([
          liveTradingApi.getWatchlist(),
          liveTradingApi.getRiskMetrics(),
        ]);
        setWatchlist(wl.data || []);
        setMetrics(rm.data || null);
      } catch { /* silent */ }
    };
    load();
    const int = setInterval(load, 10000);
    return () => clearInterval(int);
  }, [refreshKey]);

  const handleOrderPlaced = (_order: any) => {
    setRefreshKey(k => k + 1);
    setTimeout(() => setRefreshKey(k => k + 1), 1500);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      {/* ── Top Bar ── */}
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Activity className="w-5 h-5 text-green-400 animate-pulse" />
          <h1 className="text-base font-bold text-white">Live Trading Terminal</h1>
          <span className="text-xs bg-blue-600/30 text-blue-300 border border-blue-600/30 px-2 py-0.5 rounded-full">
            SIMULATION MODE
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            {wsConnected
              ? <><Wifi className="w-3.5 h-3.5 text-green-400" /><span className="text-green-400">Live</span></>
              : <><WifiOff className="w-3.5 h-3.5 text-red-400" /><span className="text-red-400">Offline</span></>
            }
          </div>
          <button onClick={() => setRefreshKey(k => k + 1)}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-700">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* ── Watchlist ticker strip ── */}
      <div className="bg-gray-900/50 border-b border-gray-800 px-6 py-2 flex-shrink-0">
        <WatchlistStrip items={watchlist} />
      </div>

      {/* ── P&L Summary ── */}
      <div className="px-6 pt-4 flex-shrink-0">
        <PnlSummary metrics={metrics} />
      </div>

      {/* ── Main 3-column grid ── */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-4 p-6 min-h-0">

        {/* Left column: Quick Order Panel */}
        <div className="flex flex-col">
          <QuickOrderPanel onOrderPlaced={handleOrderPlaced} />
        </div>

        {/* Right column: chart top + order book + positions */}
        <div className="flex flex-col gap-4 min-h-0">
          {/* Chart */}
          <ChartPanel symbol={selectedSymbol} />

          {/* Symbol quick-switch */}
          <div className="flex gap-2 flex-wrap">
            {['NIFTY', 'RELIANCE', 'TCS', 'HDFCBANK', 'INFY'].map(s => (
              <button key={s} onClick={() => setSelectedSymbol(s)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${selectedSymbol === s
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:border-gray-600'
                  }`}>
                {s}
              </button>
            ))}
          </div>

          {/* Positions (always visible) */}
          <LivePositionsTable refreshTrigger={refreshKey} />

          {/* Order Book */}
          <LiveOrderBook refreshTrigger={refreshKey} />
        </div>
      </div>
    </div>
  );
}
