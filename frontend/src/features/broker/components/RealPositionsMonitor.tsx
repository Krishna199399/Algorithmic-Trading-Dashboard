import { useState, useEffect } from "react";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";

export default function RealPositionsMonitor() {
  const [positions, setPositions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchPositions();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchPositions, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPositions = async () => {
    try {
      const response = await brokerApi.getPositions();
      // Use net positions (day + overnight combined)
      setPositions(response.data.net || []);
    } catch (error: any) {
      console.error("Failed to fetch positions:", error);
      toast.error("Failed to fetch positions");
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      await brokerApi.syncPositions();
      toast.success("Positions synced successfully");
      await fetchPositions();
    } catch (error: any) {
      console.error("Failed to sync positions:", error);
      toast.error("Failed to sync positions");
    } finally {
      setSyncing(false);
    }
  };

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const totalPnL = positions.reduce((sum, pos) => sum + (pos.pnl || 0), 0);
  const openPositions = positions.filter((pos) => pos.quantity !== 0);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold">Live Positions</h2>
          <p className="text-sm text-gray-600 mt-1">
            {openPositions.length} open position{openPositions.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm text-gray-600">Total P&L</p>
            <p
              className={`text-lg font-bold ${
                totalPnL >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {formatCurrency(totalPnL)}
            </p>
          </div>
          <button
            onClick={handleSync}
            disabled={syncing}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 text-sm"
          >
            {syncing ? "Syncing..." : "Sync"}
          </button>
        </div>
      </div>

      {openPositions.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="w-16 h-16 text-gray-300 mx-auto mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-gray-500">No open positions</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-2 text-sm font-semibold text-gray-700">
                  Symbol
                </th>
                <th className="text-left py-3 px-2 text-sm font-semibold text-gray-700">
                  Exchange
                </th>
                <th className="text-right py-3 px-2 text-sm font-semibold text-gray-700">
                  Qty
                </th>
                <th className="text-right py-3 px-2 text-sm font-semibold text-gray-700">
                  Avg Price
                </th>
                <th className="text-right py-3 px-2 text-sm font-semibold text-gray-700">
                  LTP
                </th>
                <th className="text-right py-3 px-2 text-sm font-semibold text-gray-700">
                  P&L
                </th>
                <th className="text-center py-3 px-2 text-sm font-semibold text-gray-700">
                  Product
                </th>
              </tr>
            </thead>
            <tbody>
              {openPositions.map((position, index) => (
                <tr
                  key={index}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="py-3 px-2">
                    <span className="font-medium">{position.tradingsymbol}</span>
                  </td>
                  <td className="py-3 px-2 text-sm text-gray-600">
                    {position.exchange}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span
                      className={`font-medium ${
                        position.quantity > 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {position.quantity > 0 ? "+" : ""}
                      {position.quantity}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right text-sm">
                    {formatCurrency(position.average_price)}
                  </td>
                  <td className="py-3 px-2 text-right text-sm font-medium">
                    {formatCurrency(position.last_price)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span
                      className={`font-semibold ${
                        position.pnl >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {formatCurrency(position.pnl)}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                      {position.product}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 text-xs text-gray-500 flex items-center justify-between">
        <span>Auto-refreshes every 30 seconds</span>
        <span>Last updated: {new Date().toLocaleTimeString()}</span>
      </div>
    </div>
  );
}
