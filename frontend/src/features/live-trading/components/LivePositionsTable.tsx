import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, X } from 'lucide-react';
import { liveTradingApi } from '../../../api/live-trading.api';
import toast from 'react-hot-toast';

interface LivePositionsTableProps {
    refreshTrigger?: number;
}

export default function LivePositionsTable({ refreshTrigger }: LivePositionsTableProps) {
    const [positions, setPositions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [closing, setClosing] = useState<string | null>(null);

    const fetchPositions = useCallback(async () => {
        setLoading(true);
        try {
            const res = await liveTradingApi.getPositions();
            setPositions(res.data || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchPositions(); }, [fetchPositions, refreshTrigger]);

    // Live P&L refresh every 3 seconds
    useEffect(() => {
        const interval = setInterval(fetchPositions, 3000);
        return () => clearInterval(interval);
    }, [fetchPositions]);

    const handleClose = async (positionId: string, symbol: string) => {
        setClosing(positionId);
        try {
            await liveTradingApi.closePosition(positionId);
            toast.success(`Position in ${symbol} closed at market`);
            setTimeout(fetchPositions, 500);
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Failed to close position');
        } finally {
            setClosing(null);
        }
    };

    // Totals
    const totalInvested = positions.reduce((s, p) => s + (p.invested || 0), 0);
    const totalCurrent = positions.reduce((s, p) => s + (p.currentValue || 0), 0);
    const totalPnl = totalCurrent - totalInvested;
    const totalPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

    return (
        <div className="bg-gray-900 rounded-xl border border-gray-700 flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                    Positions
                    {positions.length > 0 && (
                        <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full">
                            {positions.length}
                        </span>
                    )}
                </h3>
                <button onClick={fetchPositions} disabled={loading}
                    className="text-gray-400 hover:text-white transition-colors disabled:opacity-50">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto flex-1">
                {positions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-500 gap-2">
                        <TrendingUp className="w-8 h-8 opacity-30" />
                        <p className="text-sm">No open positions</p>
                        <p className="text-xs text-gray-600">Place an order to get started</p>
                    </div>
                ) : (
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-gray-400 border-b border-gray-700">
                                <th className="text-left px-3 py-2">Symbol</th>
                                <th className="text-right px-3 py-2">Qty</th>
                                <th className="text-right px-3 py-2">Avg Price</th>
                                <th className="text-right px-3 py-2">LTP</th>
                                <th className="text-right px-3 py-2">Invested</th>
                                <th className="text-right px-3 py-2">Current</th>
                                <th className="text-right px-3 py-2">Unrealised P&amp;L</th>
                                <th className="text-right px-3 py-2">P&amp;L %</th>
                                <th className="px-3 py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {positions.map(pos => {
                                const isProfit = pos.pnl >= 0;
                                const pnlCls = isProfit ? 'text-green-400' : 'text-red-400';
                                return (
                                    <tr key={pos.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-1.5">
                                                {isProfit ? (
                                                    <TrendingUp className="w-3 h-3 text-green-400" />
                                                ) : (
                                                    <TrendingDown className="w-3 h-3 text-red-400" />
                                                )}
                                                <span className="font-mono font-semibold text-white">{pos.symbol}</span>
                                                <span className="text-gray-500 text-[10px]">{pos.product || 'MIS'}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-2 text-right text-gray-300">{pos.quantity}</td>
                                        <td className="px-3 py-2 text-right font-mono text-gray-300">
                                            ₹{Number(pos.avgPrice || 0).toFixed(2)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-white font-semibold">
                                            ₹{Number(pos.ltp || 0).toFixed(2)}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-gray-400">
                                            ₹{Number(pos.invested || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono text-gray-300">
                                            ₹{Number(pos.currentValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                        </td>
                                        <td className={`px-3 py-2 text-right font-mono font-semibold ${pnlCls}`}>
                                            {isProfit ? '+' : ''}₹{Number(pos.pnl || 0).toFixed(2)}
                                        </td>
                                        <td className={`px-3 py-2 text-right font-mono ${pnlCls}`}>
                                            {isProfit ? '+' : ''}{Number(pos.pnlPct || 0).toFixed(2)}%
                                        </td>
                                        <td className="px-3 py-2">
                                            <button
                                                onClick={() => handleClose(pos.id, pos.symbol)}
                                                disabled={closing === pos.id}
                                                className="flex items-center gap-1 bg-red-600/20 hover:bg-red-600/40 text-red-400 hover:text-red-300 border border-red-600/30 rounded px-2 py-1 text-[10px] font-semibold transition-all disabled:opacity-50"
                                            >
                                                <X className="w-3 h-3" />
                                                {closing === pos.id ? '...' : 'Exit'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        {/* Totals row */}
                        {positions.length > 1 && (
                            <tfoot>
                                <tr className="border-t-2 border-gray-600 bg-gray-800/30">
                                    <td className="px-3 py-2 text-gray-400 font-semibold" colSpan={4}>TOTAL</td>
                                    <td className="px-3 py-2 text-right font-mono text-gray-300 font-semibold">
                                        ₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                    </td>
                                    <td className="px-3 py-2 text-right font-mono text-gray-300 font-semibold">
                                        ₹{totalCurrent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                    </td>
                                    <td className={`px-3 py-2 text-right font-mono font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {totalPnl >= 0 ? '+' : ''}₹{totalPnl.toFixed(2)}
                                    </td>
                                    <td className={`px-3 py-2 text-right font-mono font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                        {totalPnl >= 0 ? '+' : ''}{totalPct.toFixed(2)}%
                                    </td>
                                    <td />
                                </tr>
                            </tfoot>
                        )}
                    </table>
                )}
            </div>
        </div>
    );
}
