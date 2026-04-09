import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  TestTube,
  Briefcase,
  BarChart3,
  Settings,
  PlayCircle,
  LineChart,
  Users,
  PieChart,
  Monitor,
  Zap,
  Link as LinkIcon,
  Rocket,
  Target,
  Server,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface SidebarProps {
  isOpen: boolean;
}

const Sidebar = ({ isOpen }: SidebarProps) => {
  const { user } = useAuthStore();
  const location = useLocation();
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Admin menu items
  const adminNavItems = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/users', icon: Users, label: 'User Management' },
    { to: '/admin/strategies', icon: TrendingUp, label: 'Strategies' },
    { to: '/admin/trades', icon: BarChart3, label: 'Trade Monitoring' },
    { to: '/admin/system', icon: Monitor, label: 'System Health' },
    { to: '/admin/analytics', icon: PieChart, label: 'Analytics' },
  ];

  // Regular user menu items
  const userNavItems = [
    { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/app/strategies', icon: Rocket, label: 'Strategies' },
    { to: '/app/backtest', icon: TestTube, label: 'Backtesting' },
    { to: '/app/paper-trading', icon: PlayCircle, label: 'Paper Trading' },
    { to: '/app/live-trading', icon: Zap, label: 'Live Trading' },
    { to: '/app/advanced-orders', icon: Target, label: 'Advanced Orders' },
    { to: '/app/broker/connect', icon: LinkIcon, label: 'Broker' },
    { to: '/app/portfolio', icon: Briefcase, label: 'Portfolio' },
    { to: '/app/trades', icon: BarChart3, label: 'Orders & Trades' },
    { to: '/app/charts', icon: LineChart, label: 'Charts' },
    { to: '/app/deployment', icon: Server, label: 'Deployment' },
    { to: '/app/settings', icon: Settings, label: 'Settings' },
  ];

  // Choose which menu to show
  const navItems = isAdminRoute && isAdmin ? adminNavItems : userNavItems;

  if (!isOpen) return null;

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-white dark:bg-dark-800 border-r border-dark-200 dark:border-dark-700 overflow-y-auto">
      <nav className="p-4 space-y-2">
        {/* Navigation items */}
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
