import { useEffect, useState } from 'react';
import { adminApi } from '../../../api/admin.api';
import { toast } from 'react-hot-toast';
import { Activity, Database, Server, AlertCircle, CheckCircle, Clock } from 'lucide-react';

interface SystemHealth {
  status: string;
  timestamp: string;
  services: {
    database: {
      status: string;
      stats: {
        users: number;
        strategies: number;
        trades: number;
      };
    };
    api: {
      status: string;
      uptime: number;
    };
  };
}

interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: any;
  createdAt: string;
  user: {
    id: string;
    email: string;
  } | null;
}

export default function SystemMonitoring() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logsPage, setLogsPage] = useState(1);
  const [logsTotalPages, setLogsTotalPages] = useState(1);

  useEffect(() => {
    loadSystemHealth();
    loadActivityLogs();
    
    // Refresh health every 30 seconds
    const interval = setInterval(loadSystemHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadActivityLogs();
  }, [logsPage]);

  const loadSystemHealth = async () => {
    try {
      const response = await adminApi.getSystemHealth();
      setHealth(response.data.data);
    } catch (error: any) {
      toast.error('Failed to load system health');
    } finally {
      setLoading(false);
    }
  };

  const loadActivityLogs = async () => {
    try {
      const response = await adminApi.getActivityLogs({ page: logsPage, limit: 20 });
      setLogs(response.data.data.logs);
      setLogsTotalPages(response.data.data.pagination.totalPages);
    } catch (error: any) {
      toast.error('Failed to load activity logs');
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          System Monitoring
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Monitor system health and activity
        </p>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Overall Status
            </h3>
            {health?.status === 'healthy' ? (
              <CheckCircle className="w-6 h-6 text-green-600" />
            ) : (
              <AlertCircle className="w-6 h-6 text-red-600" />
            )}
          </div>
          <p
            className={`text-2xl font-bold ${
              health?.status === 'healthy'
                ? 'text-green-600'
                : 'text-red-600'
            }`}
          >
            {health?.status?.toUpperCase()}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Last checked: {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'N/A'}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Database
            </h3>
            <Database className="w-6 h-6 text-blue-600" />
          </div>
          <p
            className={`text-2xl font-bold ${
              health?.services.database.status === 'healthy'
                ? 'text-green-600'
                : 'text-red-600'
            }`}
          >
            {health?.services.database.status?.toUpperCase()}
          </p>
          <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            <p>{health?.services.database.stats.users} users</p>
            <p>{health?.services.database.stats.strategies} strategies</p>
            <p>{health?.services.database.stats.trades} trades</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              API Server
            </h3>
            <Server className="w-6 h-6 text-purple-600" />
          </div>
          <p
            className={`text-2xl font-bold ${
              health?.services.api.status === 'healthy'
                ? 'text-green-600'
                : 'text-red-600'
            }`}
          >
            {health?.services.api.status?.toUpperCase()}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Uptime: {health?.services.api.uptime ? formatUptime(health.services.api.uptime) : 'N/A'}
          </p>
        </div>
      </div>

      {/* Activity Logs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Activity Logs
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Entity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    No activity logs found
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {log.user?.email || 'System'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {log.entity}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {log.entityId ? `ID: ${log.entityId.substring(0, 8)}...` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {logsTotalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <button
              onClick={() => setLogsPage(logsPage - 1)}
              disabled={logsPage === 1}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Page {logsPage} of {logsTotalPages}
            </span>
            <button
              onClick={() => setLogsPage(logsPage + 1)}
              disabled={logsPage === logsTotalPages}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
