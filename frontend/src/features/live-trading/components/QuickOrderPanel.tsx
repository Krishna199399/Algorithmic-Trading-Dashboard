import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, TrendingDown, ChevronDown, AlertCircle, Zap } from 'lucide-react';
import { liveTradingApi } from '../../../api/live-trading.api';
import toast from 'react-hot-toast';

interface QuickOrderPanelProps {
  onOrderPlaced?: (order: any) => void;
}

const SYMBOLS = [
  'NIFTY', 'BANKNIFTY', 'RELIANCE', 'TCS', 'INFOSYS', 'HDFCBANK',
  'ICICIBANK', 'SBIN', 'WIPRO', 'BAJFINANCE', 'AXISBANK', 'KOTAKBANK',
  'LT', 'MARUTI', 'TATAMOTORS', 'ONGC', 'NTPC', 'POWERGRID',
];

export default function QuickOrderPanel({ onOrderPlaced }: QuickOrderPanelProps) {
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [symbol, setSymbol] = useState('RELIANCE');
  const [symbolSearch, setSymbolSearch] = useState('RELIANCE');
  const [showDropdown, setShowDropdown] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'sl' | 'sl-m'>('market');
  const [price, setPrice] = useState('');
  const [triggerPrice, setTriggerPrice] = useState('');
  const [product, setProduct] = useState<'MIS' | 'CNC' | 'NRML'>('MIS');
  const [validity, setValidity] = useState<'DAY' | 'IOC'>('DAY');
  const [margin, setMargin] = useState<any>(null);
  const [placing, setPlacing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const filteredSymbols = SYMBOLS.filter(s =>
    s.toLowerCase().includes(symbolSearch.toLowerCase())
  );

  const fetchMargin = useCallback(async () => {
    const qty = Number(quantity);
    if (!symbol || !qty || qty <= 0) return;
    try {
      const res = await liveTradingApi.getMargin(symbol, qty, side, product);
      setMargin(res.data);
    } catch {
      setMargin(null);
    }
  }, [symbol, quantity, side, product]);

  useEffect(() => {
    const t = setTimeout(fetchMargin, 400);
    return () => clearTimeout(t);
  }, [fetchMargin]);

  const handlePlaceOrder = async () => {
    if (!confirmed) { setConfirmed(true); return; }
    setPlacing(true);
    setConfirmed(false);
    try {
      const result = await liveTradingApi.placeOrder({
        symbol, side, quantity: Number(quantity), orderType,
        price: price ? Number(price) : undefined,
        triggerPrice: triggerPrice ? Number(triggerPrice) : undefined,
        product, validity,
      });
      if (result.status === 'FILLED') {
        toast.success(`✅ ${side.toUpperCase()} ${quantity} ${symbol} filled @ ₹${result.fillPrice?.toFixed(2)}`);
      } else {
        toast.success(`📋 Order placed — waiting for ₹${price}`);
      }
      onOrderPlaced?.(result);
      setQuantity('1'); setPrice('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Order failed');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-700 overflow-hidden h-full flex flex-col">
      <div className="px-4 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-400" />
          <span className="text-sm font-semibold text-white">Quick Order</span>
        </div>
        <span className="text-xs text-gray-400 bg-gray-700 px-2 py-0.5 rounded">SIMULATION</span>
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1 overflow-y-auto">
        {/* BUY / SELL toggle */}
        <div className="grid grid-cols-2 gap-1 bg-gray-800 p-1 rounded-lg">
          {(['buy', 'sell'] as const).map(s => (
            <button key={s} onClick={() => { setSide(s); setConfirmed(false); }}
              className={`py-2 rounded-md text-sm font-bold transition-all ${side === s
                  ? s === 'buy' ? 'bg-green-600 text-white shadow-lg shadow-green-900/30' : 'bg-red-600 text-white shadow-lg shadow-red-900/30'
                  : 'text-gray-400 hover:text-white'
                }`}>
              {s === 'buy' ? '▲ BUY' : '▼ SELL'}
            </button>
          ))}
        </div>

        {/* Symbol Search */}
        <div className="relative">
          <label className="block text-xs text-gray-400 mb-1">Symbol</label>
          <div className="relative">
            <input value={symbolSearch}
              onChange={e => { setSymbolSearch(e.target.value); setShowDropdown(true); }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              placeholder="Search symbol..."
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500 pr-8"
            />
            <ChevronDown className="absolute right-2 top-2.5 w-4 h-4 text-gray-400" />
          </div>
          {showDropdown && filteredSymbols.length > 0 && (
            <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl max-h-48 overflow-y-auto">
              {filteredSymbols.map(s => (
                <button key={s} onMouseDown={() => { setSymbol(s); setSymbolSearch(s); setShowDropdown(false); }}
                  className="w-full text-left px-3 py-2 text-sm text-white hover:bg-gray-700 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Qty + Order Type */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Qty</label>
            <input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Order Type</label>
            <select value={orderType} onChange={e => setOrderType(e.target.value as any)}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500">
              <option value="market">Market</option>
              <option value="limit">Limit</option>
              <option value="sl">SL</option>
              <option value="sl-m">SL-M</option>
            </select>
          </div>
        </div>

        {/* Price inputs for non-market orders */}
        {orderType !== 'market' && (
          <div className="grid grid-cols-2 gap-3">
            {(orderType === 'limit' || orderType === 'sl') && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Price ₹</label>
                <input type="number" step="0.05" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00"
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
            )}
            {(orderType === 'sl' || orderType === 'sl-m') && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Trigger ₹</label>
                <input type="number" step="0.05" value={triggerPrice} onChange={e => setTriggerPrice(e.target.value)} placeholder="0.00"
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500" />
              </div>
            )}
          </div>
        )}

        {/* Product + Validity */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Product</label>
            <select value={product} onChange={e => setProduct(e.target.value as any)}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500">
              <option value="MIS">MIS (Intraday)</option>
              <option value="CNC">CNC (Delivery)</option>
              <option value="NRML">NRML (F&amp;O)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Validity</label>
            <select value={validity} onChange={e => setValidity(e.target.value as any)}
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500">
              <option value="DAY">DAY</option>
              <option value="IOC">IOC</option>
            </select>
          </div>
        </div>

        {/* Margin summary */}
        {margin && (
          <div className="bg-gray-800 rounded-lg p-3 space-y-1.5 border border-gray-700">
            {[
              { label: 'LTP', value: `₹${margin.ltp?.toFixed(2)}`, cls: 'text-white' },
              { label: 'Trade Value', value: `₹${margin.tradeValue?.toLocaleString('en-IN')}`, cls: 'text-white' },
              { label: 'Margin Req', value: `₹${margin.marginRequired?.toLocaleString('en-IN')}`, cls: 'text-yellow-400 font-semibold' },
              { label: 'Total Required', value: `₹${margin.totalRequired?.toLocaleString('en-IN')}`, cls: 'text-white font-bold' },
            ].map(row => (
              <div key={row.label} className={`flex justify-between text-xs ${row.label === 'Total Required' ? 'border-t border-gray-700 pt-1.5 mt-1' : ''}`}>
                <span className="text-gray-400">{row.label}</span>
                <span className={`font-mono ${row.cls}`}>{row.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Confirm step or Place button */}
        {confirmed ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 bg-yellow-900/30 border border-yellow-700 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
              <p className="text-xs text-yellow-300">
                Confirm: <strong>{side.toUpperCase()} {quantity} {symbol}</strong> @ {orderType === 'market' ? 'Market' : `₹${price}`}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setConfirmed(false)}
                className="py-2 rounded-lg border border-gray-600 text-gray-300 text-sm hover:bg-gray-700 transition-colors">
                Cancel
              </button>
              <button onClick={handlePlaceOrder} disabled={placing}
                className={`py-2 rounded-lg text-white text-sm font-bold transition-all disabled:opacity-50 ${side === 'buy' ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'
                  }`}>
                {placing ? '⏳ Placing...' : '✓ Confirm'}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={handlePlaceOrder} disabled={!symbol || !quantity || placing}
            className={`w-full py-3 rounded-lg text-white text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${side === 'buy'
                ? 'bg-green-600 hover:bg-green-500 shadow-lg shadow-green-900/30'
                : 'bg-red-600 hover:bg-red-500 shadow-lg shadow-red-900/30'
              }`}>
            {side === 'buy' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            {side === 'buy' ? 'BUY' : 'SELL'} {symbol}
          </button>
        )}
      </div>
    </div>
  );
}
