import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

// Lazy load pages
import { lazy, Suspense } from 'react';

const LandingPage = lazy(() => import('../pages/LandingPage'));
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('../features/auth/pages/RegisterPage'));
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'));
const StrategiesPage = lazy(() => import('../features/strategies/pages/StrategiesPage'));
const StrategyBuilderPage = lazy(() => import('../features/strategies/pages/StrategyBuilderPage'));
const StrategyTemplatesPage = lazy(() => import('../features/strategies/pages/StrategyTemplatesPage'));
const BacktestPage = lazy(() => import('../features/backtesting/pages/BacktestPage'));
const PaperTradingPage = lazy(() => import('../features/paper-trading/pages/PaperTradingPage'));
const LiveTradingPage = lazy(() => import('../features/live-trading/pages/LiveTradingPage'));
const PortfolioPage = lazy(() => import('../features/portfolio/pages/PortfolioPage'));
const TradesPage = lazy(() => import('../features/trades/pages/TradesPage'));
const ChartsPage = lazy(() => import('../features/charts/pages/ChartsPage'));
const SettingsPage = lazy(() => import('../features/settings/pages/SettingsPage'));

// Broker pages
const BrokerConnectionPage = lazy(() => import('../features/broker/pages/BrokerConnectionPage'));
const BrokerCallbackPage = lazy(() => import('../features/broker/pages/BrokerCallbackPage'));
const RealTradingPage = lazy(() => import('../features/broker/pages/RealTradingPage'));

// Deployment pages
const DeploymentDashboard = lazy(() => import('../features/deployment/pages/DeploymentDashboard'));
const DeploymentDetailsPage = lazy(() => import('../features/deployment/pages/DeploymentDetailsPage'));

// Advanced Orders pages
const AdvancedOrdersPage = lazy(() => import('../features/advanced-orders/pages/AdvancedOrdersPage'));

// Note: PricingPage removed — not needed for trading platform

// Admin pages
const AdminDashboard = lazy(() => import('../features/admin/pages/AdminDashboard'));
const UserManagement = lazy(() => import('../features/admin/pages/UserManagement'));
const StrategyManagement = lazy(() => import('../features/admin/pages/StrategyManagement'));
const SystemMonitoring = lazy(() => import('../features/admin/pages/SystemMonitoring'));
const TradeMonitoring = lazy(() => import('../features/admin/pages/TradeMonitoring'));
const Analytics = lazy(() => import('../features/admin/pages/Analytics'));

// Layout
import MainLayout from '../components/layout/MainLayout';

// Loading component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
  </div>
);

// Protected Route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public Route wrapper (redirect if authenticated)
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (isAuthenticated) {
    // Redirect admins to admin dashboard, regular users to app dashboard
    if (user?.role === 'admin' || user?.role === 'superadmin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

// Admin Route wrapper
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check if user is admin or superadmin
  if (user?.role !== 'admin' && user?.role !== 'superadmin') {
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

export const AppRoutes = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        {/* Landing Page */}
        <Route path="/" element={<LandingPage />} />

        {/* Public routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <RegisterPage />
            </PublicRoute>
          }
        />
        {/* /pricing route removed — not a SaaS product */}

        {/* Protected routes */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="strategies" element={<StrategiesPage />} />
          <Route path="strategies/templates" element={<StrategyTemplatesPage />} />
          <Route path="strategies/new" element={<StrategyBuilderPage />} />
          <Route path="strategies/:id/edit" element={<StrategyBuilderPage />} />
          <Route path="backtest" element={<BacktestPage />} />
          <Route path="paper-trading" element={<PaperTradingPage />} />
          <Route path="live-trading" element={<LiveTradingPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="trades" element={<TradesPage />} />
          <Route path="charts" element={<ChartsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="broker/connect" element={<BrokerConnectionPage />} />
          <Route path="broker/trading" element={<RealTradingPage />} />
          <Route path="advanced-orders" element={<AdvancedOrdersPage />} />
          <Route path="deployment" element={<DeploymentDashboard />} />
          <Route path="deployment/:id" element={<DeploymentDetailsPage />} />
        </Route>

        {/* Broker OAuth Callback (outside MainLayout) */}
        <Route
          path="/broker/callback"
          element={
            <ProtectedRoute>
              <BrokerCallbackPage />
            </ProtectedRoute>
          }
        />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <MainLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="strategies" element={<StrategyManagement />} />
          <Route path="system" element={<SystemMonitoring />} />
          <Route path="trades" element={<TradeMonitoring />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>

        {/* Redirect old dashboard route */}
        <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};
