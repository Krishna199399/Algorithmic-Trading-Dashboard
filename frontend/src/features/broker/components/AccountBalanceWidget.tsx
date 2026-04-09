import { useState, useEffect } from "react";
import { brokerApi } from "../../../api/broker.api";

export default function AccountBalanceWidget() {
  const [margins, setMargins] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMargins();
  }, []);

  const fetchMargins = async () => {
    try {
      const response = await brokerApi.getMargins();
      setMargins(response.data);
    } catch (error: any) {
      console.error("Failed to fetch margins:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/2"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!margins || !margins.equity) {
    return null;
  }

  const equity = margins.equity;
  const availableCash = equity.available?.cash || 0;
  const utilisedDebits = equity.utilised?.debits || 0;
  const m2mRealised = equity.utilised?.m2m_realised || 0;
  const m2mUnrealised = equity.utilised?.m2m_unrealised || 0;
  const netMargin = equity.net || 0;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Account Balance</h2>
        <button
          onClick={fetchMargins}
          className="text-sm text-primary-600 hover:text-primary-700"
        >
          Refresh
        </button>
      </div>

      <div className="space-y-4">
        {/* Available Cash */}
        <div className="bg-green-50 rounded-lg p-4">
          <p className="text-sm text-green-700 mb-1">Available Cash</p>
          <p className="text-2xl font-bold text-green-900">
            {formatCurrency(availableCash)}
          </p>
        </div>

        {/* Net Margin */}
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-700 mb-1">Net Available Margin</p>
          <p className="text-2xl font-bold text-blue-900">
            {formatCurrency(netMargin)}
          </p>
        </div>

        {/* Utilised */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Utilised (Debits)</span>
            <span className="font-medium text-red-600">
              {formatCurrency(utilisedDebits)}
            </span>
          </div>
          
          {m2mRealised !== 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">M2M Realised</span>
              <span
                className={`font-medium ${
                  m2mRealised >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {formatCurrency(m2mRealised)}
              </span>
            </div>
          )}
          
          {m2mUnrealised !== 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">M2M Unrealised</span>
              <span
                className={`font-medium ${
                  m2mUnrealised >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {formatCurrency(m2mUnrealised)}
              </span>
            </div>
          )}
        </div>

        {/* Collateral */}
        {equity.available?.collateral > 0 && (
          <div className="border-t pt-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Collateral</span>
              <span className="font-medium">
                {formatCurrency(equity.available.collateral)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t">
        <p className="text-xs text-gray-500">
          Last updated: {new Date().toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
