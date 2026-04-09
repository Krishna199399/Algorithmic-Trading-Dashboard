import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useWebSocketContext } from '../contexts/WebSocketContext';

interface WebSocketIndicatorProps {
  showLabel?: boolean;
  className?: string;
}

export const WebSocketIndicator = ({ showLabel = true, className = '' }: WebSocketIndicatorProps) => {
  const { connected, connecting, error, connect } = useWebSocketContext();

  const getStatus = () => {
    if (connected) return { icon: Wifi, color: 'text-success', label: 'Connected', pulse: false };
    if (connecting) return { icon: RefreshCw, color: 'text-warning', label: 'Connecting...', pulse: true };
    if (error) return { icon: WifiOff, color: 'text-danger', label: 'Disconnected', pulse: false };
    return { icon: WifiOff, color: 'text-dark-400', label: 'Offline', pulse: false };
  };

  const status = getStatus();
  const Icon = status.icon;

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className="relative">
        <Icon className={`w-5 h-5 ${status.color} ${status.pulse ? 'animate-spin' : ''}`} />
        {connected && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="relative inline-flex rounded-full h-3 w-3 bg-success"></span>
          </span>
        )}
      </div>
      {showLabel && (
        <div className="flex flex-col">
          <span className={`text-sm font-medium ${status.color}`}>
            {status.label}
          </span>
          {error && (
            <button
              onClick={connect}
              className="text-xs text-primary-600 hover:underline"
            >
              Retry connection
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// Compact version for header
export const CompactWebSocketIndicator = () => {
  const { connected, connecting } = useWebSocketContext();

  if (connected) {
    return (
      <div className="flex items-center space-x-1.5 text-xs text-success">
        <span className="relative flex h-2 w-2">
          <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
        </span>
        <span className="font-medium">LIVE</span>
      </div>
    );
  }

  if (connecting) {
    return (
      <div className="flex items-center space-x-1 text-xs text-warning">
        <RefreshCw className="w-3 h-3 animate-spin" />
        <span>Connecting...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-1 text-xs text-danger">
      <WifiOff className="w-3 h-3" />
      <span>Offline</span>
    </div>
  );
};

// Full status card for settings/dashboard
export const WebSocketStatusCard = () => {
  const { connected, connecting, error, connect } = useWebSocketContext();

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg mb-1">Real-time Connection</h3>
          <p className="text-sm text-dark-600 dark:text-dark-400">
            WebSocket connection status
          </p>
        </div>
        <WebSocketIndicator showLabel={false} />
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-dark-600 dark:text-dark-400">Status:</span>
          <span className={`font-medium ${
            connected ? 'text-success' : connecting ? 'text-warning' : 'text-danger'
          }`}>
            {connected ? 'Connected' : connecting ? 'Connecting...' : 'Disconnected'}
          </span>
        </div>

        {error && (
          <div className="p-3 bg-danger/10 border border-danger/20 rounded-lg">
            <p className="text-sm text-danger">{error}</p>
            <button
              onClick={connect}
              className="mt-2 text-sm text-primary-600 hover:underline"
            >
              Try reconnecting
            </button>
          </div>
        )}

        {connected && (
          <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
            <p className="text-sm text-success">
              ✓ Receiving real-time updates
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
