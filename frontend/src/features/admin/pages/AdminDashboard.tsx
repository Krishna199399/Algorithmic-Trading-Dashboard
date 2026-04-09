import { useEffect, useState } from 'react';
import { adminApi } from '../../../api/admin.api';
import { toast } from 'react-hot-toast';
import {
  Users,
  TrendingUp,
  Activity,
  DollarSign,
  BarChart3,
  AlertCircle,
  Bell,
} from 'lucide-react';
import SendAnnouncementModal from '../components/SendAnnouncementModal';

interface DashboardStats {
  totalUsers: number;
  activeUsersToday: number;
  totalStrategies: number;
  totalBacktests: number;
  totalPaperPortfolios: number;
  totalTrades: number;
  newUsersThisWeek: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await adminApi.getDashboardStats();
      setStats(response.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load stats');
    } finally {
      setLoading(false);
    }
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
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Platform overview and management
            </p>
          </div>
          <button
            onClick={() => setShowAnnouncementModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
          >
            <Bell className="w-4 h-4 mr-2" />
            Send Announcement
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          icon={<Users className="w-6 h-6" />}
          color="blue"
          subtitle={`${stats?.newUsersThisWeek || 0} new this week`}
        />
        <StatsCard
          title="Active Today"
          value={stats?.activeUsersToday || 0}
          icon={<Activity className="w-6 h-6" />}
          color="green"
          subtitle="Users logged in today"
        />
        <StatsCard
          title="Total Strategies"
          value={stats?.totalStrategies || 0}
          icon={<TrendingUp className="w-6 h-6" />}
          color="purple"
          subtitle="Created by users"
        />
        <StatsCard
          title="Total Trades"
          value={stats?.totalTrades || 0}
          icon={<DollarSign className="w-6 h-6" />}
          color="yellow"
          subtitle="Executed trades"
        />
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Backtests
            </h3>
            <BarChart3 className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            {stats?.totalBacktests || 0}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Total backtests run
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Paper Portfolios
            </h3>
            <AlertCircle className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">
            {stats?.totalPaperPortfolios || 0}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Active paper trading accounts
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => (window.location.href = '/admin/users')}
            className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
          >
            <Users className="w-6 h-6 text-blue-600 mb-2" />
            <p className="font-semibold text-gray-900 dark:text-white">
              Manage Users
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              View and manage all users
            </p>
          </button>

          <button
            onClick={() => (window.location.href = '/admin/strategies')}
            className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-purple-500 dark:hover:border-purple-500 transition-colors"
          >
            <TrendingUp className="w-6 h-6 text-purple-600 mb-2" />
            <p className="font-semibold text-gray-900 dark:text-white">
              View Strategies
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Monitor all strategies
            </p>
          </button>

          <button
            onClick={() => (window.location.href = '/admin/system')}
            className="p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg hover:border-green-500 dark:hover:border-green-500 transition-colors"
          >
            <Activity className="w-6 h-6 text-green-600 mb-2" />
            <p className="font-semibold text-gray-900 dark:text-white">
              System Health
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Check system status
            </p>
          </button>
        </div>
      </div>

      <SendAnnouncementModal
        isOpen={showAnnouncementModal}
        onClose={() => setShowAnnouncementModal(false)}
      />
    </div>
  );
}

interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'purple' | 'yellow';
  subtitle?: string;
}

function StatsCard({ title, value, icon, color, subtitle }: StatsCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400',
    green: 'bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400',
    purple: 'bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400',
    yellow: 'bg-yellow-100 dark:bg-yellow-900 text-yellow-600 dark:text-yellow-400',
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {title}
        </h3>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>{icon}</div>
      </div>
      <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
      {subtitle && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{subtitle}</p>
      )}
    </div>
  );
}
