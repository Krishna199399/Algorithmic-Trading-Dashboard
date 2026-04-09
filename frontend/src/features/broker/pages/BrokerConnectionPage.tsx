import { useState, useEffect } from "react";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";

export default function BrokerConnectionPage() {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await brokerApi.getStatus();
      setStatus(response.data);
    } catch (error: any) {
      console.error("Failed to fetch status:", error);
      // Set default status when API fails
      setStatus({ connected: false, broker: null });
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      setConnecting(true);
      const response = await brokerApi.getLoginUrl();
      const loginUrl = response.data.loginUrl;
      
      // Redirect to Zerodha login
      window.location.href = loginUrl;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Failed to connect";
      console.error("Failed to get login URL:", errorMessage);
      
      // Only show toast if it's not a configuration error
      if (!errorMessage.includes("credentials") && !errorMessage.includes("API")) {
        toast.error(errorMessage);
      } else {
        toast.error("Please configure Zerodha API credentials in backend .env file");
      }
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Are you sure you want to disconnect your broker account?")) {
      return;
    }

    try {
      await brokerApi.disconnect();
      toast.success("Broker disconnected successfully");
      fetchStatus();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to disconnect");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Broker Connection</h1>
        <p className="text-gray-600 mt-2">
          Connect your Zerodha account to start real trading
        </p>
      </div>

      {/* Connection Status Card */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Connection Status</h2>
          {status?.connected ? (
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              Connected
            </span>
          ) : (
            <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
              Not Connected
            </span>
          )}
        </div>

        {status?.connected ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Broker</p>
                <p className="font-medium capitalize">{status.broker}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Connected At</p>
                <p className="font-medium">
                  {new Date(status.connectedAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Session Expires</p>
                <p className="font-medium">
                  {new Date(status.expiresAt).toLocaleString()}
                </p>
              </div>
            </div>

            {status.needsReconnect && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-yellow-800 text-sm">
                  ⚠️ Your session has expired. Please reconnect to continue trading.
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <Link
                to="/app/broker/trading"
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Start Trading
              </Link>
              <button
                onClick={handleDisconnect}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-600">
              Connect your Zerodha account to place real orders and manage your portfolio.
            </p>
            <button
              onClick={handleConnect}
              disabled={connecting}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {connecting ? "Connecting..." : "Connect Zerodha Account"}
            </button>
          </div>
        )}
      </div>

      {/* Information Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-3">What You Can Do</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start">
              <span className="text-green-600 mr-2">✓</span>
              Place real orders (Market, Limit, Stop Loss)
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">✓</span>
              View live positions and P&L
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">✓</span>
              Manage orders (Modify, Cancel)
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">✓</span>
              Check account balance and margins
            </li>
            <li className="flex items-start">
              <span className="text-green-600 mr-2">✓</span>
              Execute algorithmic strategies
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold mb-3">Important Notes</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">ℹ</span>
              Session expires after 24 hours
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">ℹ</span>
              Orders can only be placed during market hours
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">ℹ</span>
              Regular brokerage charges apply
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">ℹ</span>
              Your credentials are securely encrypted
            </li>
            <li className="flex items-start">
              <span className="text-blue-600 mr-2">ℹ</span>
              Start with small quantities for testing
            </li>
          </ul>
        </div>
      </div>

      {/* Security Notice */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">🔒 Security & Privacy</h4>
        <p className="text-sm text-blue-800">
          Your Zerodha credentials are never stored on our servers. We only store encrypted
          access tokens that expire after 24 hours. You can disconnect at any time.
        </p>
      </div>
    </div>
  );
}
