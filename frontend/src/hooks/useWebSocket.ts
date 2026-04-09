import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

interface MarketDataUpdate {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  timestamp: string;
}

interface UseWebSocketReturn {
  // Core
  isConnected: boolean;
  connected: boolean;       // alias for isConnected
  connecting: boolean;
  error: string | null;
  prices: Map<string, MarketDataUpdate>;
  // Market subscription
  subscribe: (symbols: string[]) => void;
  unsubscribe: (symbols: string[]) => void;
  subscribeToMarket: (symbols: string[]) => void;
  unsubscribeFromMarket: (symbols: string[]) => void;
  subscribeToPortfolio: (portfolioId: string) => void;
  subscribeToStrategy: (strategyId: string) => void;
  // Socket control
  connect: () => void;
  disconnect: () => void;
  // Event wrappers
  on: (event: string, handler: (...args: any[]) => void) => void;
  off: (event: string, handler?: (...args: any[]) => void) => void;
  emit: (event: string, data?: any) => void;
}

export const useWebSocket = (): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(false);
  const [prices, setPrices] = useState<Map<string, MarketDataUpdate>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  // Read token from localStorage where authStore saves it as 'accessToken'
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  useEffect(() => {
    if (!token) return;

    // Connect to WebSocket
    const socket = io(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/market-data`, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      setError(null);
    });

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    });

    socket.on('connected', (data) => {
      console.log('WebSocket:', data.message);
    });

    socket.on('error', (data) => {
      console.error('WebSocket error:', data.message);
      setError(data.message);
    });

    // Price updates
    socket.on('price-update', (updates: MarketDataUpdate[]) => {
      setPrices(prev => {
        const newPrices = new Map(prev);
        updates.forEach(update => {
          newPrices.set(update.symbol, update);
        });
        return newPrices;
      });
    });

    // Order updates
    socket.on('order-update', (order) => {
      console.log('Order update:', order);
      // You can dispatch to a global store or emit custom event
      window.dispatchEvent(new CustomEvent('order-update', { detail: order }));
    });

    // Position updates
    socket.on('position-update', (position) => {
      console.log('Position update:', position);
      window.dispatchEvent(new CustomEvent('position-update', { detail: position }));
    });

    // Trade updates
    socket.on('trade-update', (trade) => {
      console.log('Trade update:', trade);
      window.dispatchEvent(new CustomEvent('trade-update', { detail: trade }));
    });

    // Deployment updates
    socket.on('deployment-update', (deployment) => {
      console.log('Deployment update:', deployment);
      window.dispatchEvent(new CustomEvent('deployment-update', { detail: deployment }));
    });

    // Signal updates
    socket.on('signal-update', (signal) => {
      console.log('Signal update:', signal);
      window.dispatchEvent(new CustomEvent('signal-update', { detail: signal }));
    });

    // Cleanup
    return () => {
      socket.disconnect();
    };
  }, [token]);

  const subscribe = useCallback((symbols: string[]) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('subscribe', { symbols });
    }
  }, [isConnected]);

  const unsubscribe = useCallback((symbols: string[]) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('unsubscribe', { symbols });
    }
  }, [isConnected]);

  // Helpers that delegate to the socket
  const on = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler);
  }, []);

  const off = useCallback((event: string, handler?: (...args: any[]) => void) => {
    if (handler) socketRef.current?.off(event, handler);
    else socketRef.current?.off(event);
  }, []);

  const emit = useCallback((event: string, data?: any) => {
    socketRef.current?.emit(event, data);
  }, []);

  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
  }, []);

  // Named convenience subscriptions
  const subscribeToMarket = useCallback((symbols: string[]) => {
    subscribe(symbols);
  }, [subscribe]);

  const unsubscribeFromMarket = useCallback((symbols: string[]) => {
    unsubscribe(symbols);
  }, [unsubscribe]);

  const subscribeToPortfolio = useCallback((portfolioId: string) => {
    socketRef.current?.emit('subscribe-portfolio', { portfolioId });
  }, []);

  const subscribeToStrategy = useCallback((strategyId: string) => {
    socketRef.current?.emit('subscribe-strategy', { strategyId });
  }, []);

  return {
    // Core
    isConnected,
    connected: isConnected,         // alias used by older components
    connecting: false,               // socket.io auto-reconnects; expose false for compat
    error,
    prices,
    // Market subscriptions
    subscribe,
    unsubscribe,
    subscribeToMarket,
    unsubscribeFromMarket,
    subscribeToPortfolio,
    subscribeToStrategy,
    // Socket control
    connect: () => { /* socket re-connects automatically */ },
    disconnect,
    // Event wrappers
    on,
    off,
    emit,
  };
};

// Hook for subscribing to specific symbols
export const useMarketData = (symbols: string[]) => {
  const { isConnected, subscribe, unsubscribe, prices } = useWebSocket();

  useEffect(() => {
    if (isConnected && symbols.length > 0) {
      subscribe(symbols);
      return () => unsubscribe(symbols);
    }
  }, [isConnected, symbols.join(',')]);

  return {
    prices: symbols.map(symbol => prices.get(symbol)).filter(Boolean),
    isConnected,
  };
};
