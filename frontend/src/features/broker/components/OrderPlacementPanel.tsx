import { useState } from "react";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";

interface OrderPlacementPanelProps {
  onOrderPlaced: () => void;
}

export default function OrderPlacementPanel({ onOrderPlaced }: OrderPlacementPanelProps) {
  const [formData, setFormData] = useState({
    tradingsymbol: "",
    exchange: "NSE",
    transaction_type: "BUY" as "BUY" | "SELL",
    quantity: "",
    order_type: "MARKET" as "MARKET" | "LIMIT" | "SL",
    product: "CNC" as "CNC" | "MIS" | "NRML",
    price: "",
    trigger_price: "",
  });
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirmation(true);
  };

  const confirmOrder = async () => {
    try {
      setLoading(true);
      
      const orderData: any = {
        tradingsymbol: formData.tradingsymbol.toUpperCase(),
        exchange: formData.exchange,
        transaction_type: formData.transaction_type,
        quantity: parseInt(formData.quantity),
        order_type: formData.order_type,
        product: formData.product,
      };

      if (formData.order_type === "LIMIT" || formData.order_type === "SL") {
        orderData.price = parseFloat(formData.price);
      }

      if (formData.order_type === "SL") {
        orderData.trigger_price = parseFloat(formData.trigger_price);
      }

      await brokerApi.placeOrder(orderData);
      
      toast.success("Order placed successfully!");
      setShowConfirmation(false);
      
      // Reset form
      setFormData({
        tradingsymbol: "",
        exchange: "NSE",
        transaction_type: "BUY",
        quantity: "",
        order_type: "MARKET",
        product: "CNC",
        price: "",
        trigger_price: "",
      });
      
      onOrderPlaced();
    } catch (error: any) {
      console.error("Failed to place order:", error);
      toast.error(error.response?.data?.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  const calculateEstimatedValue = () => {
    const qty = parseInt(formData.quantity) || 0;
    const price = parseFloat(formData.price) || 0;
    return qty * price;
  };

  return (
    <>
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Place Order</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Symbol */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Symbol
            </label>
            <input
              type="text"
              value={formData.tradingsymbol}
              onChange={(e) =>
                setFormData({ ...formData, tradingsymbol: e.target.value.toUpperCase() })
              }
              placeholder="e.g., RELIANCE, TCS, INFY"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          {/* Exchange */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Exchange
            </label>
            <select
              value={formData.exchange}
              onChange={(e) => setFormData({ ...formData, exchange: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="NSE">NSE</option>
              <option value="BSE">BSE</option>
              <option value="NFO">NFO (Futures & Options)</option>
            </select>
          </div>

          {/* Transaction Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Transaction Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, transaction_type: "BUY" })}
                className={`px-4 py-2 rounded-lg font-medium ${
                  formData.transaction_type === "BUY"
                    ? "bg-green-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, transaction_type: "SELL" })}
                className={`px-4 py-2 rounded-lg font-medium ${
                  formData.transaction_type === "SELL"
                    ? "bg-red-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                SELL
              </button>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantity
            </label>
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder="Enter quantity"
              min="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          {/* Order Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Order Type
            </label>
            <select
              value={formData.order_type}
              onChange={(e) =>
                setFormData({ ...formData, order_type: e.target.value as any })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="MARKET">Market</option>
              <option value="LIMIT">Limit</option>
              <option value="SL">Stop Loss</option>
            </select>
          </div>

          {/* Price (for Limit and SL orders) */}
          {(formData.order_type === "LIMIT" || formData.order_type === "SL") && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price
              </label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="Enter price"
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
          )}

          {/* Trigger Price (for SL orders) */}
          {formData.order_type === "SL" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trigger Price
              </label>
              <input
                type="number"
                value={formData.trigger_price}
                onChange={(e) =>
                  setFormData({ ...formData, trigger_price: e.target.value })
                }
                placeholder="Enter trigger price"
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
          )}

          {/* Product Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product Type
            </label>
            <select
              value={formData.product}
              onChange={(e) => setFormData({ ...formData, product: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="CNC">CNC (Delivery)</option>
              <option value="MIS">MIS (Intraday)</option>
              <option value="NRML">NRML (Normal)</option>
            </select>
          </div>

          {/* Estimated Value */}
          {formData.order_type !== "MARKET" && formData.price && formData.quantity && (
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Estimated Value:</span>
                <span className="font-semibold">
                  ₹{calculateEstimatedValue().toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-medium text-white ${
              formData.transaction_type === "BUY"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {loading ? "Placing Order..." : `Place ${formData.transaction_type} Order`}
          </button>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-bold mb-4">Confirm Order</h3>
            
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Symbol:</span>
                <span className="font-semibold">{formData.tradingsymbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Exchange:</span>
                <span className="font-semibold">{formData.exchange}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className={`font-semibold ${
                  formData.transaction_type === "BUY" ? "text-green-600" : "text-red-600"
                }`}>
                  {formData.transaction_type}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Quantity:</span>
                <span className="font-semibold">{formData.quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Order Type:</span>
                <span className="font-semibold">{formData.order_type}</span>
              </div>
              {formData.price && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Price:</span>
                  <span className="font-semibold">₹{formData.price}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Product:</span>
                <span className="font-semibold">{formData.product}</span>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
              <p className="text-sm text-yellow-800">
                ⚠️ This is a real order that will be executed on your Zerodha account.
                Please verify all details before confirming.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={confirmOrder}
                disabled={loading}
                className={`flex-1 px-4 py-2 rounded-lg text-white ${
                  formData.transaction_type === "BUY"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                } disabled:opacity-50`}
              >
                {loading ? "Placing..." : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
