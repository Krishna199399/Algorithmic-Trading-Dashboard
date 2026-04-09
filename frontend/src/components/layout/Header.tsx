import { Menu, User, LogOut, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useNavigate } from 'react-router-dom';
import { NotificationCenter } from '../NotificationCenter';
import { CompactPriceTicker } from '../PriceTicker';

interface HeaderProps {
  onMenuClick: () => void;
}

const Header = ({ onMenuClick }: HeaderProps) => {
  const { user, logout } = useAuthStore();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.firstName || user?.email || 'User';

  const roleBadge = user?.role === 'admin' || user?.role === 'superadmin'
    ? 'Admin'
    : 'Trader';

  return (
    <header className="bg-white dark:bg-dark-800 border-b border-dark-200 dark:border-dark-700 sticky top-0 z-50">
      <div className="flex items-center justify-between px-6 py-4">

        {/* Left: Hamburger + Brand */}
        <div className="flex items-center space-x-4">
          <button
            onClick={onMenuClick}
            className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>

          <h1 className="text-2xl font-bold text-primary-600">
            AlgoTrading
          </h1>
        </div>

        {/* Center: Live Price Ticker */}
        <div className="hidden lg:block flex-1 mx-8">
          <CompactPriceTicker />
        </div>

        {/* Right: Theme toggle + Notifications + User */}
        <div className="flex items-center space-x-3">
          {/* Dark / Light toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? (
              <Sun className="w-6 h-6 text-yellow-500" />
            ) : (
              <Moon className="w-6 h-6 text-dark-600" />
            )}
          </button>

          {/* Notification Centre */}
          <NotificationCenter />

          {/* User menu */}
          <div className="flex items-center space-x-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium">{displayName}</p>
              <p className="text-xs text-dark-500">{roleBadge}</p>
            </div>

            <div className="relative group">
              <button className="p-2 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700 transition-colors">
                <User className="w-6 h-6" />
              </button>

              {/* Dropdown */}
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-dark-800 rounded-lg shadow-lg border border-dark-200 dark:border-dark-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                <div className="px-4 py-3 border-b border-dark-100 dark:border-dark-700">
                  <p className="text-sm font-medium truncate">{displayName}</p>
                  <p className="text-xs text-dark-500 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 w-full px-4 py-2 text-left hover:bg-dark-100 dark:hover:bg-dark-700 rounded-b-lg text-red-500"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
