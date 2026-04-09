import { useState, useEffect } from "react";
import { deploymentApi } from "../../../api/deployment.api";
import { strategiesApi } from "../../../api/strategies.api";
import { toast } from "react-hot-toast";

interface DeployStrategyModalProps {
  onClose: () => void;
  onSuccess: () => void;
  preSelectedStrategyId?: string;
}

export default function DeployStrategyModal({ onClose, onSuccess, preSelectedStrategyId }: DeployStrategyModalProps) {
  const [strategies, setStrategies] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    strategyId: preSelectedStrategyId || "",
    name: "",
    mode: "continuous",
    dailyLossLimit: "",
    maxPositions: "5",
    maxOrdersPerDay: "50",
    positionSizeLimit: "",
    autoExecute: true,
    requireApproval: false,
  });

  useEffect(() => {
    fetchStrategies();
  }, []);

  useEffect(() => {
    if (preSelectedStrategyId) {
      setFormData(prev => ({ ...prev, strategyId: preSelectedStrategyId }));
    }
  }, [preSelectedStrategyId]);

  const fetchStrategies = async () => {
    try {
      const response = await strategiesApi.getStrategies();
      setStrategies(response.data || []);
    } catch (error) {
      console.error("Failed to fetch strategies:", error);
      toast.error("Failed to load strategies");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.strategyId) {
      toast.error("Please select a strategy");
      return;
    }

    if (!formData.name) {
      toast.error("Please enter a deployment name");
      return;
    }

    try {
      setLoading(true);
      
      const data: any = {
        strategyId: formData.strategyId,
        name: formData.name,
        mode: formData.mode,
        autoExecute: formData.autoExecute,
        requireApproval: formData.requireApproval,
      };

      if (formData.dailyLossLimit) {
        data.dailyLossLimit = parseFloat(formData.dailyLossLimit);
      }
      if (formData.maxPositions) {
        data.maxPositions = parseInt(formData.maxPositions);
      }
      if (formData.maxOrdersPerDay) {
        data.maxOrdersPerDay = parseInt(formData.maxOrdersPerDay);
      }
      if (formData.positionSizeLimit) {
        data.positionSizeLimit = parseFloat(formData.positionSizeLimit);
      }

      await deploymentApi.deployStrategy(data);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to deploy strategy:", error);
      toast.error(error.response?.data?.message || "Failed to deploy strategy");
    } finally {
      setLoading(false);
    }
  };

  const selectedStrategy = strategies.find((s) => s.id === formData.strategyId);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Deploy Strategy</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Strategy Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Strategy *
              </label>
              <select
                value={formData.strategyId}
                onChange={(e) => setFormData({ ...formData, strategyId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              >
                <option value="">Choose a strategy...</option>
                {strategies.map((strategy) => (
                  <option key={strategy.id} value={strategy.id}>
                    {strategy.name} ({strategy.type})
                  </option>
                ))}
              </select>
              {selectedStrategy && (
                <p className="text-sm text-gray-600 mt-2">
                  {selectedStrategy.description || "No description"}
                </p>
              )}
            </div>

            {/* Deployment Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deployment Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., RSI Strategy - Live"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>

            {/* Execution Mode */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Execution Mode
              </label>
              <select
                value={formData.mode}
                onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="continuous">Continuous (Every 5 minutes)</option>
                <option value="scheduled">Scheduled</option>
                <option value="manual">Manual</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Continuous mode executes strategy every 5 minutes automatically
              </p>
            </div>

            {/* Risk Management */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Management</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Daily Loss Limit (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.dailyLossLimit}
                    onChange={(e) => setFormData({ ...formData, dailyLossLimit: e.target.value })}
                    placeholder="e.g., 5000"
                    step="100"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Positions
                  </label>
                  <input
                    type="number"
                    value={formData.maxPositions}
                    onChange={(e) => setFormData({ ...formData, maxPositions: e.target.value })}
                    placeholder="5"
                    min="1"
                    max="20"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Max Orders Per Day
                  </label>
                  <input
                    type="number"
                    value={formData.maxOrdersPerDay}
                    onChange={(e) => setFormData({ ...formData, maxOrdersPerDay: e.target.value })}
                    placeholder="50"
                    min="1"
                    max="200"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Position Size Limit (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.positionSizeLimit}
                    onChange={(e) => setFormData({ ...formData, positionSizeLimit: e.target.value })}
                    placeholder="e.g., 50000"
                    step="1000"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Execution Settings */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Execution Settings</h3>
              
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.autoExecute}
                    onChange={(e) => setFormData({ ...formData, autoExecute: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Auto-execute orders (Place orders automatically)
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.requireApproval}
                    onChange={(e) => setFormData({ ...formData, requireApproval: e.target.checked })}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Require manual approval for each signal
                  </span>
                </label>
              </div>
            </div>

            {/* Warning */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div>
                  <h4 className="font-semibold text-yellow-900 text-sm">Important</h4>
                  <p className="text-sm text-yellow-800 mt-1">
                    This will deploy your strategy for real trading. Make sure you have:
                  </p>
                  <ul className="text-sm text-yellow-800 mt-2 space-y-1 list-disc list-inside">
                    <li>Connected your broker account</li>
                    <li>Tested the strategy in paper trading</li>
                    <li>Set appropriate risk limits</li>
                    <li>Sufficient account balance</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {loading ? "Deploying..." : "Deploy Strategy"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
