import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, XCircle } from 'lucide-react';
import { liveTradingApi } from '../../../api/live-trading.api';
import toast from 'react-hot-toast';

type OrderTab = 'all' | 'pending' | 'filled' | 'cancelled';

const STATUS_CONFIG: Record<string, { label: string; cls: string; dot: string }> = {
    FILLED: { label: 'FILLED', cls: 'text-green-400', dot: 'bg-green-400' },
    PENDING: { label: 'PENDING', cls: 'text-yellow-400', dot: 'bg-yellow-400' },
    CANCELLED: { label: 'CANCELLED', cls: 'text-gray-500', dot: 'bg-gray-500' },
    REJECTED: { label: 'REJECTED', cls: 'text-red-400', dot: 'bg-red-400' },
    PARTIAL: { label: 'PARTIAL', cls: 'text-blue-400', dot: 'bg-blue-400' },
};

interface LiveOrderBookProps {
    refreshTrigger?: number;
}

export default function LiveOrderBook({ refreshTrigger }: LiveOrderBookProps) {
    const [orders, setOrders] = useState<any[]>([]);
    const [tab, setTab] = useState<OrderTab>('all');
    const [loading, setLoading] = useState(false);
    const [cancelling, setCancelling] = useState<string | null>(null);

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        try {
            const res = await liveTradingApi.getOrders();
            setOrders(res.data || []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchOrders(); }, [fetchOrders, refreshTrigger]);

    // Poll every 5s to catch WebSocket-pushed updates
    useEffect(() => {
        const interval = setInterval(fetchOrders, 5000);
        return () => clearInterval(interval);
    }, [fetchOrders]);

    const handleCancel = async (orderId: string) => {
        setCancelling(orderId);
        try {
            await liveTradingApi.cancelOrder(orderId);
            toast.success('Order cancelled');
            fetchOrders();
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Failed to cancel');
        } finally {
            setCancelling(null);
        }
    };

    const filtered = orders.filter(o => {
        if (tab === 'all') return true;
        if (tab === 'pending') return o.status === 'PENDING' || o.status === 'PARTIAL';
        if (tab === 'filled') return o.status === 'FILLED';
        if (tab === 'cancelled') return o.status === 'CANCELLED' || o.status === 'REJECTED';
        return true;
    });

    const tabs: { key: OrderTab; label: string }[] = [
        { key: 'all', label: `All (${orders.length})` },
        { key: 'pending', label: `Pending (${orders.filter(o => o.status === 'PENDING').length})` },
        { key: 'filled', label: `Filled (${orders.filter(o => o.status === 'FILLED').length})` },
        { key: 'cancelled', label: `Cancelled (${orders.filter(o => o.status === 'CANCELLED').length})` },
    ];

    const fmt = (iso: string) =>
        iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';

    return (
        <div className="bg-gray-900 rounded-xl border border-gray-700 flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Order Book</h3>
                <button onClick={fetchOrders} disabled={loading}
                    className="text-gray-400 hover:text-white transition-colors disabled:opacity-50">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-700 bg-gray-800/50 overflow-x-auto">
                {tabs.map(t => (
                    <button key={t.key} onClick={() => setTab(t.key)}
                        className={`px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors border-b-2 ${tab === t.key
                                ? 'border-blue-500 text-blue-400'
                                : 'border-transparent text-gray-400 hover:text-white'
                            }`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="overflow-x-auto flex-1">
                {filtered.length === 0 ? (
                    <div className="flex items-center justify-center py-12 text-gray-500 text-sm">
                        No orders yet
                    </div>
                ) : (
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="text-gray-400 border-b border-gray-700">
                                <th className="text-left px-3 py-2">Symbol</th>
                                <th className="text-left px-3 py-2">Side</th>
                                <th className="text-right px-3 py-2">Qty</th>
                                <th className="text-right px-3 py-2">Price</th>
                                <th className="text-right px-3 py-2">Fill</th>
                                <th className="text-left px-3 py-2">Status</th>
                                <th className="text-left px-3 py-2">Type</th>
                                <th className="text-left px-3 py-2">Time</th>
                                <th className="px-3 py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(order => {
                                const sc = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
                                return (
                                    <tr key={order.id}
                                        className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                                        <td className="px-3 py-2 font-mono font-semibold text-white">{order.symbol}</td>
                                        <td className={`px-3 py-2 font-bold ${order.side === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                                            {order.side?.toUpperCase()}
                                        </td>
                                        <td className="px-3 py-2 text-right text-gray-300">{order.quantity}</td>
                                        <td className="px-3 py-2 text-right text-gray-300 font-mono">
                                            {order.price ? `₹${Number(order.price).toFixed(2)}` : 'MKT'}
                                        </td>
                                        <td className="px-3 py-2 text-right text-gray-300 font-mono">
                                            {order.avgFillPrice ? `₹${Number(order.avgFillPrice).toFixed(2)}` : '—'}
                                        </td>
                                        <td className="px-3 py-2">
                                            <span className={`flex items-center gap-1.5 ${sc.cls}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                                                {sc.label}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2 text-gray-400 uppercase">{order.orderType}</td>
                                        <td className="px-3 py-2 text-gray-400 font-mono">{fmt(order.placedAt)}</td>
                                        <td className="px-3 py-2">
                                            {order.status === 'PENDING' && (
                                                <button onClick={() => handleCancel(order.id)}
                                                    disabled={cancelling === order.id}
                                                    className="flex items-center gap-1 text-red-400 hover:text-red-300 transition-colors disabled:opacity-50">
                                                    <XCircle className="w-3.5 h-3.5" />
                                                    {cancelling === order.id ? '...' : 'Cancel'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
