import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, TrendingUp, BarChart3, Target, Copy } from 'lucide-react';
import { strategyTemplatesApi, StrategyTemplate } from '../../../api/strategies.api';

const StrategyTemplatesPage = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<StrategyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingTemplate, setCreatingTemplate] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      console.log('Loading templates...');
      const response = await strategyTemplatesApi.getAll();
      console.log('Templates response:', response);
      const res = response as any;
      if (res.success && res.data) {
        setTemplates(res.data);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUseTemplate = async (templateId: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();

    if (creatingTemplate) {
      console.log('Already creating a template, ignoring click');
      return; // Prevent multiple clicks
    }

    setCreatingTemplate(templateId);

    try {
      console.log('Using template:', templateId);
      const response = await strategyTemplatesApi.createFromTemplate(templateId);
      console.log('Create response:', response);

      const res = response as any;
      if (res.success) {
        alert(`Strategy "${res.data.name}" created successfully!`);
        navigate('/app/strategies');
      } else {
        alert(res.message || 'Failed to create strategy');
        setCreatingTemplate(null);
      }
    } catch (error: any) {
      console.error('Error creating strategy:', error);
      alert(error.response?.data?.message || error.message || 'Failed to create strategy');
      setCreatingTemplate(null);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'advanced':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getIcon = (templateId: string) => {
    if (templateId.includes('rsi')) return <Zap className="w-6 h-6" />;
    if (templateId.includes('ma')) return <TrendingUp className="w-6 h-6" />;
    if (templateId.includes('bollinger')) return <BarChart3 className="w-6 h-6" />;
    if (templateId.includes('macd')) return <Target className="w-6 h-6" />;
    return <Zap className="w-6 h-6" />;
  };

  const filteredTemplates = filter === 'all'
    ? templates
    : templates.filter(t => t.difficulty === filter);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Strategy Templates
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Choose from pre-built strategies and customize them to your needs
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 border-b border-gray-200 dark:border-dark-700">
        {['all', 'beginner', 'intermediate', 'advanced'].map((level) => (
          <button
            key={level}
            onClick={() => setFilter(level as any)}
            className={`px-4 py-2 font-medium capitalize transition-colors ${filter === level
                ? 'text-primary-600 border-b-2 border-primary-600'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            {level}
          </button>
        ))}
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((template) => (
          <div
            key={template.id}
            className="bg-white dark:bg-dark-800 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-dark-700">
              <div className="flex items-start justify-between mb-3">
                <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-lg text-primary-600">
                  {getIcon(template.id)}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${getDifficultyColor(
                    template.difficulty
                  )}`}
                >
                  {template.difficulty}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {template.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                {template.description}
              </p>
            </div>

            {/* Stats */}
            <div className="p-6 bg-gray-50 dark:bg-dark-900 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Expected Return</span>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                  {template.expectedReturn}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Win Rate</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {template.winRate}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Timeframe</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {template.timeframe}
                </span>
              </div>
            </div>

            {/* Tags */}
            <div className="px-6 py-3 border-t border-gray-200 dark:border-dark-700">
              <div className="flex flex-wrap gap-2">
                {template.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-gray-100 dark:bg-dark-700 text-gray-700 dark:text-gray-300 rounded text-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Button */}
            <div className="p-6 pt-4">
              <button
                onClick={(e) => handleUseTemplate(template.id, e)}
                disabled={creatingTemplate === template.id}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creatingTemplate === template.id ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Use This Template</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            No templates found for this difficulty level
          </p>
        </div>
      )}
    </div>
  );
};

export default StrategyTemplatesPage;
