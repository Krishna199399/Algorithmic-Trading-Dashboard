import { useEffect, useRef, memo } from 'react';
import { useThemeStore } from '../store/themeStore';

interface TradingViewChartProps {
  symbol: string;
  interval?: string;
  height?: number;
  autosize?: boolean;
  studies?: string[];
  showToolbar?: boolean;
}

export const TradingViewChart = memo(({
  symbol,
  interval = 'D',
  height = 600,
  autosize = true,
  studies = [],
  showToolbar = true,
}: TradingViewChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isDarkMode } = useThemeStore();
  const widgetRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clean up previous widget
    if (widgetRef.current) {
      try {
        widgetRef.current.remove();
      } catch (e) {
        console.error('Error removing widget:', e);
      }
    }

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (typeof (window as any).TradingView !== 'undefined' && containerRef.current) {
        widgetRef.current = new (window as any).TradingView.widget({
          container_id: containerRef.current.id,
          autosize: autosize,
          height: autosize ? undefined : height,
          symbol: `NSE:${symbol}`,
          interval: interval,
          timezone: 'Asia/Kolkata',
          theme: isDarkMode ? 'dark' : 'light',
          style: '1',
          locale: 'en',
          toolbar_bg: isDarkMode ? '#1f2937' : '#f1f3f6',
          enable_publishing: false,
          hide_side_toolbar: !showToolbar,
          allow_symbol_change: true,
          save_image: true,
          studies: studies.length > 0 ? studies : [
            'RSI@tv-basicstudies',
            'MASimple@tv-basicstudies',
          ],
          show_popup_button: true,
          popup_width: '1000',
          popup_height: '650',
        });
      }
    };

    document.head.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      if (widgetRef.current) {
        try {
          widgetRef.current.remove();
        } catch (e) {
          console.error('Error cleaning up widget:', e);
        }
      }
    };
  }, [symbol, interval, isDarkMode, height, autosize, studies, showToolbar]);

  return (
    <div
      id={`tradingview_${symbol}_${Date.now()}`}
      ref={containerRef}
      className={`w-full ${autosize ? 'h-full' : ''}`}
      style={autosize ? {} : { height: `${height}px` }}
    />
  );
});

TradingViewChart.displayName = 'TradingViewChart';

// Mini chart for dashboard/cards
export const MiniTradingViewChart = memo(({ symbol }: { symbol: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isDarkMode } = useThemeStore();

  useEffect(() => {
    if (!containerRef.current) return;

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      symbol: `NSE:${symbol}`,
      width: '100%',
      height: '100%',
      locale: 'en',
      dateRange: '1D',
      colorTheme: isDarkMode ? 'dark' : 'light',
      trendLineColor: 'rgba(41, 98, 255, 1)',
      underLineColor: 'rgba(41, 98, 255, 0.3)',
      underLineBottomColor: 'rgba(41, 98, 255, 0)',
      isTransparent: false,
      autosize: true,
      largeChartUrl: '',
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [symbol, isDarkMode]);

  return (
    <div className="tradingview-widget-container w-full h-full">
      <div ref={containerRef} className="tradingview-widget-container__widget w-full h-full"></div>
    </div>
  );
});

MiniTradingViewChart.displayName = 'MiniTradingViewChart';
