import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { deploymentApi } from "../../../api/deployment.api";
import { toast } from "react-hot-toast";

export default function DeploymentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"signals" | "logs">("signals");

  useEffect(() => {
    if (id) {
      fetchDeploymentDetails();
      // Auto-refresh every 30 seconds
      const interval = setInterval(fetchDeploymentDetails, 30000);
      return () => clearInterval(interval);
    }
  }, [id]);

  const fetchDeploymentDetails = async () => {
    try {
      const response = await deploymentApi.getDeploymentDetails(id!);
      setDeployment(response.data);
    } catch (error: any) {
      console.error("Failed to fetch deployment details:", error);
      toast.error("Failed to load deployment details");
    } finally {
      setLoading(false);
    }
  };

  const handleStartStop = async (action: "start" | "stop" | "pause") => {
    try {
      if (action === "start") {
        await deploymentApi.startDeployment(id!);
        toast.success("Deployment started");
      } else if (action === "stop") {
        await deploymentApi.stopDeployment(id!);
        toast.success("Deployment stopped");
      } else {
        await deploymentApi.pauseDeployment(id!);
        toast.success("Deployment paused");
      }
      fetchDeploymentDetails();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${action} deployment`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "running":
        return "bg-green-100 text-green-800";
      case "stopped":
        return "bg-gray-100 text-gray-800";
      case "paused":
        return "bg-yellow-100 text-yellow-800";
      case "error":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getSignalStatusColor = (status: string) => {
    switch (status) {
      case "executed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "rejected":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case "SUCCESS":
        return "text-green-600";
      case "ERROR":
        return "text-red-600";
      case "WARNING":
        return "text-yellow-600";
      default:
        return "text-gray-600";
    }
  };

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!deployment) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-600">Deployment not found</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate("/app/deployment")}
          className="text-primary-600 hover:text-primary-700 mb-4 flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Deployments
        </button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{deployment.name}</h1>
            <p className="text-gray-600 mt-1">{deployment.strategy?.name}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(deployment.status)}`}>
              {deployment.status}
            </span>
            {deployment.status === "stopped" && (
              <button
                onClick={() => handleStartStop("start")}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Start
              </button>
            )}
            {deployment.status === "running" && (
              <>
                <button
                  onClick={() => handleStartStop("pause")}
                  className="px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
                >
                  Pause
                </button>
                <button
                  onClick={() => handleStartStop("stop")}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Stop
                </button>
              </>
            )}
            {deployment.status === "paused" && (
              <>
                <button
                  onClick={() => handleStartStop("start")}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Resume
                </button>
                <button
                  onClick={() => handleStartStop("stop")}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Stop
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600">Total Signals</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{deployment.totalSignals}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600">Total Orders</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{deployment.totalOrders}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600">Success Rate</p>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {deployment.totalOrders > 0
              ? `${Math.round((deployment.successfulOrders / deployment.totalOrders) * 100)}%`
              : "0%"}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-sm text-gray-600">Total P&L</p>
          <p className={`text-3xl font-bold mt-2 ${Number(deployment.totalPnl) >= 0 ? "text-green-600" : "text-red-600"}`}>
            {formatCurrency(Number(deployment.totalPnl))}
          </p>
        </div>
      </div>

      {/* Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Configuration</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Mode</p>
            <p className="font-medium capitalize">{deployment.mode}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Daily Loss Limit</p>
            <p className="font-medium">
              {deployment.dailyLossLimit ? formatCurrency(Number(deployment.dailyLossLimit)) : "Not set"}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Positions</p>
            <p className="font-medium">{deployment.maxPositions}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Orders/Day</p>
            <p className="font-medium">{deployment.maxOrdersPerDay}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Auto Execute</p>
            <p className="font-medium">{deployment.autoExecute ? "Yes" : "No"}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Require Approval</p>
            <p className="font-medium">{deployment.requireApproval ? "Yes" : "No"}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Last Run</p>
            <p className="font-medium">
              {deployment.lastRunAt ? new Date(deployment.lastRunAt).toLocaleString() : "Never"}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Deployed At</p>
            <p className="font-medium">
              {deployment.deployedAt ? new Date(deployment.deployedAt).toLocaleString() : "N/A"}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab("signals")}
              className={`px-6 py-3 font-medium ${
                activeTab === "signals"
                  ? "border-b-2 border-primary-600 text-primary-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Signals ({deployment.signals?.length || 0})
            </button>
            <button
              onClick={() => setActiveTab("logs")}
              className={`px-6 py-3 font-medium ${
                activeTab === "logs"
                  ? "border-b-2 border-primary-600 text-primary-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Execution Logs ({deployment.executionLogs?.length || 0})
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === "signals" && (
            <div className="space-y-3">
              {deployment.signals && deployment.signals.length > 0 ? (
                deployment.signals.map((signal: any) => (
                  <div key={signal.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-lg">{signal.symbol}</span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            signal.action === "BUY" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                          }`}>
                            {signal.action}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getSignalStatusColor(signal.status)}`}>
                            {signal.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {signal.signalType} • Qty: {signal.quantity}
                        </p>
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(signal.generatedAt).toLocaleString()}
                      </span>
                    </div>
                    {signal.reason && (
                      <p className="text-sm text-gray-600 mt-2">{signal.reason}</p>
                    )}
                    {signal.orderId && (
                      <p className="text-xs text-gray-500 mt-2">Order ID: {signal.orderId}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">No signals generated yet</p>
              )}
            </div>
          )}

          {activeTab === "logs" && (
            <div className="space-y-2">
              {deployment.executionLogs && deployment.executionLogs.length > 0 ? (
                deployment.executionLogs.map((log: any) => (
                  <div key={log.id} className="flex items-start gap-3 py-2 border-b border-gray-100">
                    <span className="text-xs text-gray-500 w-32 flex-shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                    <span className={`text-xs font-medium w-20 flex-shrink-0 ${getLogLevelColor(log.level)}`}>
                      {log.level}
                    </span>
                    <span className="text-sm text-gray-900 flex-1">{log.message}</span>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-500 py-8">No execution logs yet</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
