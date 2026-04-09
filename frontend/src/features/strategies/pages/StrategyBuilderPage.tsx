import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { strategiesApi, CreateStrategyDto } from '../../../api/strategies.api';

const StrategyBuilderPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const [loading, setLoading] = useState(false);
  const [strategy, setStrategy] = useState<CreateStrategyDto>({
    name: '',
    description: '',
    type: 'technical',
    symbols: [],
    timeframe: '1h',
    config: {
      indicators: [],
      entryConditions: [],
      exitConditions: [],
    },
    riskParameters: {
      maxPositionSize: 10000,
      stopLossPercent: 2,
      takeProfitPercent: 5,
      maxDailyLoss: 5000,
      maxOpenPositions: 3,
    },
    isPublic: false,
  });

  const [symbolInput, setSymbolInput] = useState('');

  useEffect(() => {
    if (isEditMode) {
      loadStrategy();
    }
  }, [id]);

  const loadStrategy = async () => {
    try {
      const response = await strategiesApi.getOne(id!);
      const data = response.data;
      setStrategy({
        name: data.name,
        description: data.description,
        type: data.type,
        symbols: data.symbols,
        timeframe: data.timeframe,
        config: data.config,
        riskParameters: data.riskParameters,
        isPublic: data.isPublic,
      });
    } catch (error) {
      console.error('Failed to load strategy:', error);
      alert('Failed to load strategy');
    }
  };

  const handleAddSymbol = () => {
    if (symbolInput && !strategy.symbols.includes(symbolInput.toUpperCase())) {
      setStrategy({
        ...strategy,
        symbols: [...strategy.symbols, symbolInput.toUpperCase()],
      });
      setSymbolInput('');
    }
  };

  const handleRemoveSymbol = (symbol: string) => {
    setStrategy({
      ...strategy,
      symbols: strategy.symbols.filter(s => s !== symbol),
    });
  };

  const handleAddIndicator = () => {
    setStrategy({
      ...strategy,
      config: {
        ...strategy.config,
        indicators: [
          ...strategy.config.indicators,
          { type: 'SMA', period: 20, field: 'close' },
        ],
      },
    });
  };

  const handleRemoveIndicator = (index: number) => {
    const newIndicators = [...strategy.config.indicators];
    newIndicators.splice(index, 1);
    setStrategy({
      ...strategy,
      config: { ...strategy.config, indicators: newIndicators },
    });
  };

  const handleUpdateIndicator = (index: number, field: string, value: any) => {
    const newIndicators = [...strategy.config.indicators];
    newIndicators[index] = { ...newIndicators[index], [field]: value };
    setStrategy({
      ...strategy,
      config: { ...strategy.config, indicators: newIndicators },
    });
  };

  const handleAddCondition = (type: 'entry' | 'exit') => {
    const field = type === 'entry' ? 'entryConditions' : 'exitConditions';
    setStrategy({
      ...strategy,
      config: {
        ...strategy.config,
        [field]: [
          ...strategy.config[field],
          { indicator: 'SMA', operator: 'crosses_above', value: 'price' },
        ],
      },
    });
  };

  const handleRemoveCondition = (type: 'entry' | 'exit', index: number) => {
    const field = type === 'entry' ? 'entryConditions' : 'exitConditions';
    const newConditions = [...strategy.config[field]];
    newConditions.splice(index, 1);
    setStrategy({
      ...strategy,
      config: { ...strategy.config, [field]: newConditions },
    });
  };

  const handleSave = async () => {
    if (!strategy.name) {
      alert('Please enter a strategy name');
      return;
    }

    if (strategy.symbols.length === 0) {
      alert('Please add at least one symbol');
      return;
    }

    setLoading(true);
    try {
      if (isEditMode) {
        await strategiesApi.update(id!, strategy);
        alert('Strategy updated successfully!');
      } else {
        await strategiesApi.create(strategy);
        alert('Strategy created successfully!');
      }
      navigate('/app/strategies');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to save strategy');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 bg-white dark:bg-dark-900 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/app/strategies')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-dark-800 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {isEditMode ? 'Edit Strategy' : 'Create New Strategy'}
            </h1>
            <p className="text-gray-500 dark:text-gray-400">
              Build your algorithmic trading strategy
            </p>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center space-x-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            <span>{loading ? 'Saving...' : 'Save Strategy'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Configuration */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Strategy Name *
                </label>
                <input
                  type="text"
                  value={strategy.name}
                  onChange={(e) => setStrategy({ ...strategy, name: e.target.value })}
                  placeholder="e.g., MA Crossover Strategy"
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Description
                </label>
                <textarea
                  value={strategy.description}
                  onChange={(e) => setStrategy({ ...strategy, description: e.target.value })}
                  placeholder="Describe your strategy..."
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Strategy Type
                  </label>
                  <select
                    value={strategy.type}
                    onChange={(e) => setStrategy({ ...strategy, type: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="technical">Technical Analysis</option>
                    <option value="fundamental">Fundamental Analysis</option>
                    <option value="quantitative">Quantitative</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Timeframe
                  </label>
                  <select
                    value={strategy.timeframe}
                    onChange={(e) => setStrategy({ ...strategy, timeframe: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="1m">1 Minute</option>
                    <option value="5m">5 Minutes</option>
                    <option value="15m">15 Minutes</option>
                    <option value="1h">1 Hour</option>
                    <option value="4h">4 Hours</option>
                    <option value="1d">1 Day</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Symbols */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Trading Symbols</h2>
            <div className="space-y-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={symbolInput}
                  onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSymbol()}
                  placeholder="Enter symbol (e.g., RELIANCE)"
                  className="flex-1 px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
                <button
                  onClick={handleAddSymbol}
                  className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-semibold"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {strategy.symbols.map((symbol) => (
                  <span
                    key={symbol}
                    className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium flex items-center space-x-2"
                  >
                    <span>{symbol}</span>
                    <button
                      onClick={() => handleRemoveSymbol(symbol)}
                      className="hover:text-primary-900 dark:hover:text-primary-100"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Indicators */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Technical Indicators</h2>
              <button
                onClick={handleAddIndicator}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold"
              >
                + Add Indicator
              </button>
            </div>

            <div className="space-y-3">
              {strategy.config.indicators.map((indicator: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-dark-900 rounded-lg"
                >
                  <select
                    value={indicator.type}
                    onChange={(e) => handleUpdateIndicator(index, 'type', e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="SMA">SMA</option>
                    <option value="EMA">EMA</option>
                    <option value="RSI">RSI</option>
                    <option value="MACD">MACD</option>
                    <option value="BB">Bollinger Bands</option>
                  </select>

                  <input
                    type="number"
                    value={indicator.period}
                    onChange={(e) => handleUpdateIndicator(index, 'period', Number(e.target.value))}
                    placeholder="Period"
                    className="w-24 px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  />

                  <select
                    value={indicator.field}
                    onChange={(e) => handleUpdateIndicator(index, 'field', e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="close">Close</option>
                    <option value="open">Open</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                  </select>

                  <button
                    onClick={() => handleRemoveIndicator(index)}
                    className="ml-auto text-red-500 hover:text-red-700 font-bold"
                  >
                    Remove
                  </button>
                </div>
              ))}

              {strategy.config.indicators.length === 0 && (
                <p className="text-center py-4 text-gray-400 dark:text-gray-500">
                  No indicators added yet
                </p>
              )}
            </div>
          </div>

          {/* Entry Conditions */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Entry Conditions</h2>
              <button
                onClick={() => handleAddCondition('entry')}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold"
              >
                + Add Condition
              </button>
            </div>

            <div className="space-y-3">
              {strategy.config.entryConditions.map((condition: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-dark-900 rounded-lg"
                >
                  <span className="text-sm text-gray-700 dark:text-gray-300">When</span>
                  <select
                    value={condition.indicator}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.entryConditions];
                      newConditions[index] = { ...newConditions[index], indicator: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, entryConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="SMA">SMA</option>
                    <option value="EMA">EMA</option>
                    <option value="RSI">RSI</option>
                    <option value="MACD">MACD</option>
                    <option value="BB">Bollinger Bands</option>
                  </select>
                  <select
                    value={condition.operator}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.entryConditions];
                      newConditions[index] = { ...newConditions[index], operator: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, entryConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="crosses_above">Crosses Above</option>
                    <option value="crosses_below">Crosses Below</option>
                    <option value="greater_than">Greater Than</option>
                    <option value="less_than">Less Than</option>
                  </select>
                  <select
                    value={condition.value}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.entryConditions];
                      newConditions[index] = { ...newConditions[index], value: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, entryConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="price">Price</option>
                    <option value="SMA">SMA</option>
                    <option value="EMA">EMA</option>
                    <option value="RSI">RSI</option>
                    <option value="MACD">MACD</option>
                    <option value="BB_UPPER">BB Upper</option>
                    <option value="BB_LOWER">BB Lower</option>
                    <option value="30">30</option>
                    <option value="50">50</option>
                    <option value="70">70</option>
                  </select>
                  <button
                    onClick={() => handleRemoveCondition('entry', index)}
                    className="ml-auto text-red-500 hover:text-red-700 font-bold"
                  >
                    Remove
                  </button>
                </div>
              ))}

              {strategy.config.entryConditions.length === 0 && (
                <p className="text-center py-4 text-gray-400 dark:text-gray-500">
                  No entry conditions added yet
                </p>
              )}
            </div>
          </div>

          {/* Exit Conditions */}
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Exit Conditions</h2>
              <button
                onClick={() => handleAddCondition('exit')}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold"
              >
                + Add Condition
              </button>
            </div>

            <div className="space-y-3">
              {strategy.config.exitConditions.map((condition: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-dark-900 rounded-lg"
                >
                  <span className="text-sm text-gray-700 dark:text-gray-300">When</span>
                  <select
                    value={condition.indicator}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.exitConditions];
                      newConditions[index] = { ...newConditions[index], indicator: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, exitConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="SMA">SMA</option>
                    <option value="EMA">EMA</option>
                    <option value="RSI">RSI</option>
                    <option value="MACD">MACD</option>
                    <option value="BB">Bollinger Bands</option>
                  </select>
                  <select
                    value={condition.operator}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.exitConditions];
                      newConditions[index] = { ...newConditions[index], operator: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, exitConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="crosses_above">Crosses Above</option>
                    <option value="crosses_below">Crosses Below</option>
                    <option value="greater_than">Greater Than</option>
                    <option value="less_than">Less Than</option>
                  </select>
                  <select
                    value={condition.value}
                    onChange={(e) => {
                      const newConditions = [...strategy.config.exitConditions];
                      newConditions[index] = { ...newConditions[index], value: e.target.value };
                      setStrategy({
                        ...strategy,
                        config: { ...strategy.config, exitConditions: newConditions },
                      });
                    }}
                    className="px-3 py-2 bg-white dark:bg-dark-800 border border-gray-300 dark:border-dark-700 rounded text-gray-900 dark:text-white"
                  >
                    <option value="price">Price</option>
                    <option value="SMA">SMA</option>
                    <option value="EMA">EMA</option>
                    <option value="RSI">RSI</option>
                    <option value="MACD">MACD</option>
                    <option value="BB_UPPER">BB Upper</option>
                    <option value="BB_LOWER">BB Lower</option>
                    <option value="30">30</option>
                    <option value="50">50</option>
                    <option value="70">70</option>
                  </select>
                  <button
                    onClick={() => handleRemoveCondition('exit', index)}
                    className="ml-auto text-red-500 hover:text-red-700 font-bold"
                  >
                    Remove
                  </button>
                </div>
              ))}

              {strategy.config.exitConditions.length === 0 && (
                <p className="text-center py-4 text-gray-400 dark:text-gray-500">
                  No exit conditions added yet
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Risk Management Sidebar */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-dark-800 p-6 rounded-lg border border-gray-200 dark:border-dark-700 shadow-sm sticky top-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Risk Management</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Max Position Size (₹)
                </label>
                <input
                  type="number"
                  value={strategy.riskParameters.maxPositionSize}
                  onChange={(e) =>
                    setStrategy({
                      ...strategy,
                      riskParameters: {
                        ...strategy.riskParameters,
                        maxPositionSize: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Stop Loss (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={strategy.riskParameters.stopLossPercent}
                  onChange={(e) =>
                    setStrategy({
                      ...strategy,
                      riskParameters: {
                        ...strategy.riskParameters,
                        stopLossPercent: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Take Profit (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={strategy.riskParameters.takeProfitPercent}
                  onChange={(e) =>
                    setStrategy({
                      ...strategy,
                      riskParameters: {
                        ...strategy.riskParameters,
                        takeProfitPercent: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Max Daily Loss (₹)
                </label>
                <input
                  type="number"
                  value={strategy.riskParameters.maxDailyLoss}
                  onChange={(e) =>
                    setStrategy({
                      ...strategy,
                      riskParameters: {
                        ...strategy.riskParameters,
                        maxDailyLoss: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Max Open Positions
                </label>
                <input
                  type="number"
                  value={strategy.riskParameters.maxOpenPositions}
                  onChange={(e) =>
                    setStrategy({
                      ...strategy,
                      riskParameters: {
                        ...strategy.riskParameters,
                        maxOpenPositions: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-dark-900 border border-gray-300 dark:border-dark-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-dark-700">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={strategy.isPublic}
                    onChange={(e) => setStrategy({ ...strategy, isPublic: e.target.checked })}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Make strategy public
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrategyBuilderPage;
