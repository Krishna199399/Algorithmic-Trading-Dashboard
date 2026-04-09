import { useEffect, useRef, useState, memo, useCallback } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, HistogramData, ColorType, CrosshairMode, Time } from 'lightweight-charts';
import { getCandles, CandleData } from '../api/market-data.api';
import { useThemeStore } from '../store/themeStore';

interface StockChartProps {
    symbol: string;
    interval?: string;
    height?: number;
    showVolume?: boolean;
    showToolbar?: boolean;
    className?: string;
}

const INTERVALS = [
    { label: '1m', value: '1m' },
    { label: '5m', value: '5m' },
    { label: '15m', value: '15m' },
    { label: '1H', value: '1h' },
    { label: '1D', value: '1d' },
    { label: '1W', value: '1w' },
];

export const StockChart = memo(({
    symbol,
    interval: initialInterval = '1d',
    height = 500,
    showVolume = true,
    showToolbar = true,
    className = '',
}: StockChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
    const { isDarkMode } = useThemeStore();
    const [activeInterval, setActiveInterval] = useState(initialInterval);
    const [loading, setLoading] = useState(true);
    const [lastPrice, setLastPrice] = useState<CandleData | null>(null);

    // Colors
    const colors = isDarkMode
        ? {
            bg: '#0f172a',
            text: '#e2e8f0',
            grid: '#1e293b',
            border: '#334155',
            upColor: '#22c55e',
            downColor: '#ef4444',
            crosshair: '#94a3b8',
            volumeUp: 'rgba(34, 197, 94, 0.3)',
            volumeDown: 'rgba(239, 68, 68, 0.3)',
        }
        : {
            bg: '#ffffff',
            text: '#1e293b',
            grid: '#f1f5f9',
            border: '#e2e8f0',
            upColor: '#16a34a',
            downColor: '#dc2626',
            crosshair: '#64748b',
            volumeUp: 'rgba(22, 163, 74, 0.3)',
            volumeDown: 'rgba(220, 38, 38, 0.3)',
        };

    // Create chart
    useEffect(() => {
        if (!chartContainerRef.current) return;

        // Clean previous chart
        if (chartRef.current) {
            chartRef.current.remove();
            chartRef.current = null;
        }

        const chart = createChart(chartContainerRef.current, {
            width: chartContainerRef.current.clientWidth,
            height: height,
            layout: {
                background: { type: ColorType.Solid, color: colors.bg },
                textColor: colors.text,
                fontFamily: "'Inter', 'Segoe UI', sans-serif",
                fontSize: 12,
            },
            grid: {
                vertLines: { color: colors.grid },
                horzLines: { color: colors.grid },
            },
            crosshair: {
                mode: CrosshairMode.Normal,
                vertLine: { color: colors.crosshair, width: 1, style: 3 },
                horzLine: { color: colors.crosshair, width: 1, style: 3 },
            },
            rightPriceScale: {
                borderColor: colors.border,
                scaleMargins: { top: 0.1, bottom: showVolume ? 0.25 : 0.05 },
            },
            timeScale: {
                borderColor: colors.border,
                timeVisible: activeInterval !== '1d' && activeInterval !== '1w',
                secondsVisible: false,
                rightOffset: 5,
                barSpacing: 8,
            },
            handleScroll: { vertTouchDrag: false },
        });

        // Candlestick series
        const candleSeries = chart.addCandlestickSeries({
            upColor: colors.upColor,
            downColor: colors.downColor,
            borderDownColor: colors.downColor,
            borderUpColor: colors.upColor,
            wickDownColor: colors.downColor,
            wickUpColor: colors.upColor,
        });

        // Volume histogram
        let volumeSeries: ISeriesApi<'Histogram'> | null = null;
        if (showVolume) {
            volumeSeries = chart.addHistogramSeries({
                color: colors.volumeUp,
                priceFormat: { type: 'volume' },
                priceScaleId: '',
            });
            volumeSeries.priceScale().applyOptions({
                scaleMargins: { top: 0.8, bottom: 0 },
            });
        }

        // Resize observer
        const resizeObserver = new ResizeObserver(entries => {
            for (const entry of entries) {
                chart.applyOptions({ width: entry.contentRect.width });
            }
        });
        resizeObserver.observe(chartContainerRef.current);

        chartRef.current = chart;
        candleSeriesRef.current = candleSeries;
        volumeSeriesRef.current = volumeSeries;

        return () => {
            resizeObserver.disconnect();
            chart.remove();
            chartRef.current = null;
        };
    }, [isDarkMode, height, showVolume]);

    // Fetch and set data
    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            // Determine date range based on interval
            const to = new Date().toISOString().split('T')[0];
            let from: string;
            switch (activeInterval) {
                case '1m':
                case '5m':
                    from = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    break;
                case '15m':
                case '1h':
                    from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    break;
                case '1w':
                    from = new Date(Date.now() - 730 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
                    break;
                default: // 1d
                    from = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            }

            const candles = await getCandles(symbol, activeInterval, from, to);
            if (!candles || candles.length === 0) return;

            // Map to Lightweight Charts format
            const candleData: CandlestickData[] = candles.map(c => ({
                time: c.time as Time,
                open: c.open,
                high: c.high,
                low: c.low,
                close: c.close,
            }));

            const volumeData: HistogramData[] = candles.map(c => ({
                time: c.time as Time,
                value: c.volume,
                color: c.close >= c.open
                    ? colors.volumeUp
                    : colors.volumeDown,
            }));

            if (candleSeriesRef.current) {
                candleSeriesRef.current.setData(candleData);
            }
            if (volumeSeriesRef.current) {
                volumeSeriesRef.current.setData(volumeData);
            }

            // Scroll to latest
            chartRef.current?.timeScale().fitContent();

            // Store last candle for header
            const last = candles[candles.length - 1];
            setLastPrice(last);
        } catch (err) {
            console.error('Failed to load chart data:', err);
        } finally {
            setLoading(false);
        }
    }, [symbol, activeInterval, colors.volumeUp, colors.volumeDown]);

    useEffect(() => {
        if (candleSeriesRef.current) {
            loadData();
        }
    }, [loadData, candleSeriesRef.current]);

    // Price change color
    const priceChange = lastPrice ? lastPrice.close - lastPrice.open : 0;
    const priceChangePercent = lastPrice && lastPrice.open > 0
        ? ((priceChange / lastPrice.open) * 100).toFixed(2)
        : '0.00';
    const isUp = priceChange >= 0;

    return (
        <div className={`rounded-xl overflow-hidden border ${isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-white'} ${className}`}>
            {/* ── Header Bar ── */}
            {showToolbar && (
                <div className={`flex items-center justify-between px-4 py-3 border-b ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                    {/* Left: Symbol + Price */}
                    <div className="flex items-center gap-4">
                        <div>
                            <span className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                {symbol}
                            </span>
                            <span className={`ml-2 text-xs px-2 py-0.5 rounded ${isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-gray-100 text-gray-500'}`}>
                                NSE
                            </span>
                        </div>

                        {lastPrice && (
                            <div className="flex items-center gap-2">
                                <span className={`text-xl font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                                    ₹{lastPrice.close.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                </span>
                                <span className={`text-sm font-medium px-2 py-0.5 rounded ${isUp ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'}`}>
                                    {isUp ? '▲' : '▼'} {Math.abs(priceChange).toFixed(2)} ({priceChangePercent}%)
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Right: Interval Selector */}
                    <div className="flex items-center gap-1">
                        {INTERVALS.map(int => (
                            <button
                                key={int.value}
                                onClick={() => setActiveInterval(int.value)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeInterval === int.value
                                    ? isDarkMode
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-blue-500 text-white'
                                    : isDarkMode
                                        ? 'text-slate-400 hover:bg-slate-700 hover:text-white'
                                        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                                    }`}
                            >
                                {int.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Chart Area ── */}
            <div className="relative">
                {loading && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/20 backdrop-blur-sm">
                        <div className="flex items-center gap-2">
                            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                            <span className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-gray-600'}`}>
                                Loading chart...
                            </span>
                        </div>
                    </div>
                )}
                <div ref={chartContainerRef} />
            </div>
        </div>
    );
});

StockChart.displayName = 'StockChart';
export default StockChart;
