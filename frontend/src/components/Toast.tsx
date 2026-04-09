import { useEffect, useState } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastProps {
  toast: ToastMessage;
  onClose: (id: string) => void;
}

const Toast = ({ toast, onClose }: ToastProps) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const duration = toast.duration || 5000;
    const timer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [toast.duration]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose(toast.id);
    }, 300);
  };

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-success" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-danger" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      case 'info':
        return <Info className="w-5 h-5 text-primary-600" />;
    }
  };

  const getBackgroundColor = () => {
    switch (toast.type) {
      case 'success':
        return 'bg-success/10 border-success/20';
      case 'error':
        return 'bg-danger/10 border-danger/20';
      case 'warning':
        return 'bg-warning/10 border-warning/20';
      case 'info':
        return 'bg-primary-100 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800';
    }
  };

  return (
    <div
      className={`flex items-start space-x-3 p-4 rounded-lg border shadow-lg backdrop-blur-sm transition-all duration-300 ${getBackgroundColor()} ${
        isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm text-dark-900 dark:text-white">
          {toast.title}
        </h4>
        {toast.message && (
          <p className="text-sm text-dark-600 dark:text-dark-400 mt-1">
            {toast.message}
          </p>
        )}
      </div>
      <button
        onClick={handleClose}
        className="flex-shrink-0 p-1 hover:bg-dark-200 dark:hover:bg-dark-700 rounded transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

// Toast Container Component
export const ToastContainer = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    // Listen for custom toast events
    const handleToast = (event: CustomEvent<ToastMessage>) => {
      const newToast = {
        ...event.detail,
        id: event.detail.id || `toast-${Date.now()}`,
      };
      setToasts((prev) => [...prev, newToast]);
    };

    window.addEventListener('show-toast' as any, handleToast);

    return () => {
      window.removeEventListener('show-toast' as any, handleToast);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2 max-w-md w-full pointer-events-none">
      <div className="space-y-2 pointer-events-auto">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </div>
    </div>
  );
};

// Toast utility functions
export const toast = {
  success: (title: string, message?: string, duration?: number) => {
    const event = new CustomEvent('show-toast', {
      detail: { type: 'success', title, message, duration },
    });
    window.dispatchEvent(event);
  },

  error: (title: string, message?: string, duration?: number) => {
    const event = new CustomEvent('show-toast', {
      detail: { type: 'error', title, message, duration },
    });
    window.dispatchEvent(event);
  },

  info: (title: string, message?: string, duration?: number) => {
    const event = new CustomEvent('show-toast', {
      detail: { type: 'info', title, message, duration },
    });
    window.dispatchEvent(event);
  },

  warning: (title: string, message?: string, duration?: number) => {
    const event = new CustomEvent('show-toast', {
      detail: { type: 'warning', title, message, duration },
    });
    window.dispatchEvent(event);
  },
};
