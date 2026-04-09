import { useState, useEffect } from "react";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import OrderPlacementPanel from "../components/OrderPlacementPanel";
import RealPositionsMonitor from "../components/RealPositionsMonitor";
import RealOrdersWidget from "../components/RealOrdersWidget";
import AccountBalanceWidget from "../components/AccountBalanceWidget";

export default function RealTradingPage() {
  const navigate = useNavigate();
  const [connectionStatus, setConnectionStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      const response = await brokerApi.getStatus();
      
      if (!response.data.connected) {
        toast.error("Please connect your broker account first");
        navigate("/app/broker/connect");
        return;
      }

      if (response.data.needsReconnect) {
        toast.error("Your session has expired. Please reconnect.");
        navigate("/app/broker/connect");
        return;
      }

      setConnectionStatus(response.data);
    } catch (error: any) {
      console.error("Failed to check connection:", error);
      toast.error("Failed to verify broker connection");
      navigate("/app/broker/connect");
    } finally {
      setLoading(false);
    }
  };

  const handleOrderPlaced = () => {
    // Refresh all widgets
    setRefreshKey((prev) => prev + 1);
    toast.success("Order placed successfully!");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Real Trading</h1>
            <p className="text-gray-600 mt-1">
              Live trading with your Zerodha account
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
              Connected to {connectionStatus?.broker}
            </span>
          </div>
        </div>
      </div>

      {/* Warning Banner */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <svg
            className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div>
            <h3 className="font-semibold text-yellow-900">Real Money Trading</h3>
            <p className="text-sm text-yellow-800 mt-1">
              You are trading with real money. All orders will be executed on your Zerodha account.
              Please verify all details before placing orders. Regular brokerage charges apply.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Order Placement */}
        <div className="lg:col-span-1">
          <OrderPlacementPanel onOrderPlaced={handleOrderPlaced} />
          <div className="mt-6">
            <AccountBalanceWidget key={refreshKey} />
          </div>
        </div>

        {/* Right Column - Positions and Orders */}
        <div className="lg:col-span-2 space-y-6">
          <RealPositionsMonitor key={`positions-${refreshKey}`} />
          <RealOrdersWidget key={`orders-${refreshKey}`} onOrderCancelled={handleOrderPlaced} />
        </div>
      </div>
    </div>
  );
}
