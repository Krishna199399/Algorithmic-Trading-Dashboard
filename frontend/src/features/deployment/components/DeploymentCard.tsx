import { Link } from "react-router-dom";

interface DeploymentCardProps {
  deployment: any;
  onStartStop: (id: string, action: "start" | "stop" | "pause") => void;
}

export default function DeploymentCard({ deployment, onStartStop }: DeploymentCardProps) {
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "running":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
          </svg>
        );
      case "stopped":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
          </svg>
        );
      case "paused":
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      default:
        return null;
    }
  };

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <Link
              to={`/app/deployment/${deployment.id}`}
              className="text-lg font-semibold text-gray-900 hover:text-primary-600"
            >
              {deployment.name}
            </Link>
            <p className="text-sm text-gray-600 mt-1">
              {deployment.strategy?.name || "Unknown Strategy"}
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(deployment.status)}`}>
            {getStatusIcon(deployment.status)}
            {deployment.status}
          </span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-600">Total Signals</p>
            <p className="text-lg font-semibold text-gray-900">{deployment.totalSignals || 0}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600">Total Orders</p>
            <p className="text-lg font-semibold text-gray-900">{deployment.totalOrders || 0}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600">Success Rate</p>
            <p className="text-lg font-semibold text-green-600">
              {deployment.totalOrders > 0
                ? `${Math.round((deployment.successfulOrders / deployment.totalOrders) * 100)}%`
                : "0%"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600">Total P&L</p>
            <p className={`text-lg font-semibold ${Number(deployment.totalPnl) >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(Number(deployment.totalPnl) || 0)}
            </p>
          </div>
        </div>

        {/* Mode & Schedule */}
        <div className="mb-4 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-gray-600 capitalize">{deployment.mode}</span>
            </div>
            {deployment.autoExecute && (
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-gray-600">Auto-Execute</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {deployment.status === "stopped" && (
            <button
              onClick={() => onStartStop(deployment.id, "start")}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
            >
              Start
            </button>
          )}
          {deployment.status === "running" && (
            <>
              <button
                onClick={() => onStartStop(deployment.id, "pause")}
                className="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm font-medium"
              >
                Pause
              </button>
              <button
                onClick={() => onStartStop(deployment.id, "stop")}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
              >
                Stop
              </button>
            </>
          )}
          {deployment.status === "paused" && (
            <>
              <button
                onClick={() => onStartStop(deployment.id, "start")}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
              >
                Resume
              </button>
              <button
                onClick={() => onStartStop(deployment.id, "stop")}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
              >
                Stop
              </button>
            </>
          )}
          <Link
            to={`/app/deployment/${deployment.id}`}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
