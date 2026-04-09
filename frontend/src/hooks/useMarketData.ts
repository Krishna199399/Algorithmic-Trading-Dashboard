import { useState, useEffect, useCallback } from 'react';
import { useWebSocketContext } from '../contexts/WebSocketContext';

interface MarketData {
  symbol: string;
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
  timestamp: string;
}

export const useMarketData = (symbols: string[] = []) => {
  const { connected, on, off, subscribeToMarket, unsubscribeFromMarket } = useWebSocketContext();
  const [marketData, setMarketData] = useState<Map<string, MarketData>>(new Map());
  const [loading, setLoading] = useState(true);

  const handleMarketUpdate = useCallback((data: MarketData) => {
    setMarketData(prev => {
      const updated = new Map(prev);
      updated.set(data.symbol, data);
      return updated;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!connected || symbols.length === 0) return;

    // Subscribe to symbols
    subscribeToMarket(symbols);

    // Listen for updates
    on('market:update', handleMarketUpdate);

    // Cleanup
    return () => {
      off('market:update', handleMarketUpdate);
      unsubscribeFromMarket(symbols);
    };
  }, [connected, symbols, subscribeToMarket, unsubscribeFromMarket, on, off, handleMarketUpdate]);

  const getPrice = useCallback((symbol: string): number | null => {
    return marketData.get(symbol)?.price || null;
  }, [marketData]);

  const getData = useCallback((symbol: string): MarketData | null => {
    return marketData.get(symbol) || null;
  }, [marketData]);

  return {
    marketData: Array.from(marketData.values()),
    getPrice,
    getData,
    loading,
    connected,
  };
};
