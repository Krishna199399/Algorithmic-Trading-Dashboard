import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { brokerApi } from "../../../api/broker.api";
import { toast } from "react-hot-toast";

export default function BrokerCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    const requestToken = searchParams.get("request_token");
    const status = searchParams.get("status");

    // Check if user denied access
    if (status === "error" || !requestToken) {
      setStatus("error");
      setErrorMessage("Connection cancelled or failed");
      setTimeout(() => navigate("/app/broker/connect"), 3000);
      return;
    }

    try {
      // Exchange request token for access token
      await brokerApi.handleCallback(requestToken);
      
      setStatus("success");
      toast.success("Broker connected successfully!");
      
      // Redirect to trading page after 2 seconds
      setTimeout(() => navigate("/app/broker/trading"), 2000);
    } catch (error: any) {
      console.error("Callback error:", error);
      setStatus("error");
      setErrorMessage(error.response?.data?.message || "Failed to connect broker");
      toast.error("Failed to connect broker");
      
      // Redirect back to connection page after 3 seconds
      setTimeout(() => navigate("/app/broker/connect"), 3000);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        {status === "processing" && (
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Connecting to Zerodha...
            </h2>
            <p className="text-gray-600">
              Please wait while we establish a secure connection
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Connected Successfully!
            </h2>
            <p className="text-gray-600">
              Redirecting to trading dashboard...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Connection Failed
            </h2>
            <p className="text-gray-600 mb-4">{errorMessage}</p>
            <p className="text-sm text-gray-500">
              Redirecting back to connection page...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
