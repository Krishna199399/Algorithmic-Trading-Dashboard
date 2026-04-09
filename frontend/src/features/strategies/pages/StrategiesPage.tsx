import { useState, useEffect } from 'react';
import { Plus, Play, Edit, Trash2, TrendingUp, Sparkles, Rocket, Pause } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { strategiesApi, Strategy } from '../../../api/strategies.api';
import { deploymentApi } from '../../../api/deployment.api';
import { toast } from 'react-hot-toast';
import DeployStrategyModal from '../../deployment/components/DeployStrategyModal';

const StrategiesPage = () => {
  const navigate = useNavigate();
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [deployments, setDeployments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [strategiesRes, deploymentsRes] = await Promise.all([
        strategiesApi.getAll(),
        deploymentApi.getDeployments(),
      ]);
      setStrategies(strategiesRes.data || []);
      setDeployments(deploymentsRes.data || []);
    } catch (error) {
      console.error('Failed to load data:', error);
      setStrategies([]);
      setDeployments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this strategy?')) return;

    try {
      await strategiesApi.delete(id);
      toast.success('Strategy deleted successfully');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete strategy');
    }
  };

  const handleDeploy = (strategyId: string) => {
    setSelectedStrategyId(strategyId);
    setShowDeployModal(true);
  };

  const handleDeploySuccess = () => {
    setShowDeployModal(false);
    setSelectedStrategyId('');
    loadData();
    toast.success('Strategy deployed successfully!');
  };

  const handleStartStop = async (deploymentId: string, action: 'start' | 'stop' | 'pause') => {
    try {
      if (action === 'start') {
        await deploymentApi.startDeployment(deploymentId);
        toast.success('Deployment started');
      } else if (action === 'stop') {
        await deploymentApi.stopDeployment(deploymentId);
        toast.success('Deployment stopped');
      } else {
        await deploymentApi.pauseDeployment(deploymentId);
        toast.success('Deployment paused');
      }
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || `Failed to ${action} deployment`);
    }
  };

  const getDeploymentForStrategy = (strategyId: string) => {
    return deployments.find(d => d.strategyId === strategyId && ['running', 'paused'].includes(d.status));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'running':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'deployed':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'stopped':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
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
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Strategies</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Create and manage your trading strategies
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => navigate('/app/strategies/templates')}
            className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold"
          >
            <Sparkles className="w-5 h-5" />
            <span>Browse Templates</span>
          </button>
          <button
            onClick={() => navigate('/app/strategies/new')}
            className="flex items-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
          >
            <Plus className="w-5 h-5" />
            <span>New Strategy</span>
          </button>
        </div>
      </div>

      {!strategies || strategies.length === 0 ? (
        <div className="bg-white dark:bg-dark-800 p-12 rounded-lg border border-gray-200 dark:border-dark-700 text-center">
          <div className="max-w-md mx-auto">
            <TrendingUp className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">No Strategies Yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Get started by creating your first trading strategy or browse our templates
            </p>
            <button
              onClick={() => navigate('/app/strategies/new')}
              className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
            >
              Create Your First Strategy
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {strategies.map((strategy) => {
            const deployment = getDeploymentForStrategy(strategy.id);
            
            return (
              <div
                key={strategy.id}
                className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-1 text-gray-900 dark:text-white">
                      {strategy.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {strategy.description || 'No description'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(deployment?.status || strategy.status)}`}>
                    {deployment ? deployment.status.toUpperCase() : strategy.status.toUpperCase()}
                  </span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {strategy.symbols.slice(0, 2).join(', ')}
                    {strategy.symbols.length > 2 && ` +${strategy.symbols.length - 2}`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4 pb-4 border-b border-gray-200 dark:border-dark-700">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Type</p>
                    <p className="font-semibold text-gray-900 dark:text-white capitalize">{strategy.type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Timeframe</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{strategy.timeframe || 'N/A'}</p>
                  </div>
                </div>

                {/* Deployment Stats */}
                {deployment && (
                  <div className="mb-4 p-3 bg-gray-50 dark:bg-dark-700 rounded-lg">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Signals</p>
                        <p className="font-bold text-gray-900 dark:text-white">{deployment.totalSignals}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Orders</p>
                        <p className="font-bold text-gray-900 dark:text-white">{deployment.totalOrders}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">P&L</p>
                        <p className={`font-bold ${Number(deployment.totalPnl) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          ₹{Number(deployment.totalPnl).toFixed(0)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigate(`/app/strategies/${strategy.id}/edit`)}
                    className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-gray-100 dark:bg-dark-700 hover:bg-gray-200 dark:hover:bg-dark-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit</span>
                  </button>

                  {!deployment && (
                    <button
                      onClick={() => handleDeploy(strategy.id)}
                      className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                    >
                      <Rocket className="w-4 h-4" />
                      <span>Deploy</span>
                    </button>
                  )}

                  {deployment && deployment.status === 'stopped' && (
                    <button
                      onClick={() => handleStartStop(deployment.id, 'start')}
                      className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start</span>
                    </button>
                  )}

                  {deployment && deployment.status === 'running' && (
                    <button
                      onClick={() => handleStartStop(deployment.id, 'pause')}
                      className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-sm font-medium"
                    >
                      <Pause className="w-4 h-4" />
                      <span>Pause</span>
                    </button>
                  )}

                  {deployment && deployment.status === 'paused' && (
                    <button
                      onClick={() => handleStartStop(deployment.id, 'start')}
                      className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium"
                    >
                      <Play className="w-4 h-4" />
                      <span>Resume</span>
                    </button>
                  )}

                  {deployment && (
                    <button
                      onClick={() => navigate(`/app/deployment/${deployment.id}`)}
                      className="px-3 py-2 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-medium"
                      title="View Details"
                    >
                      <TrendingUp className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(strategy.id)}
                    className="px-3 py-2 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Deploy Strategy Modal */}
      {showDeployModal && (
        <DeployStrategyModal
          onClose={() => {
            setShowDeployModal(false);
            setSelectedStrategyId('');
          }}
          onSuccess={handleDeploySuccess}
          preSelectedStrategyId={selectedStrategyId}
        />
      )}
    </div>
  );
};

export default StrategiesPage;
