// Strategy Templates - Pre-built strategies users can clone

export interface StrategyTemplate {
  id: string;
  name: string;
  description: string;
  type: string;
  symbols: string[];
  timeframe: string;
  config: {
    indicators: any[];
    entryConditions: any[];
    exitConditions: any[];
  };
  riskParameters: {
    maxPositionSize: number;
    stopLossPercent: number;
    takeProfitPercent: number;
    maxDailyLoss: number;
    maxOpenPositions: number;
  };
  expectedReturn: string;
  winRate: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
}

export const STRATEGY_TEMPLATES: StrategyTemplate[] = [
  {
    id: 'rsi-oversold-overbought',
    name: 'RSI Oversold/Overbought',
    description: 'Buy when RSI drops below 40 (oversold), sell when RSI rises above 60 (overbought). Simple and effective for ranging markets.',
    type: 'technical',
    symbols: ['RELIANCE', 'TCS', 'INFY'],
    timeframe: '1d',
    config: {
      indicators: [
        { type: 'RSI', period: 14, field: 'close' },
      ],
      entryConditions: [
        { indicator: 'RSI', operator: 'less_than', value: '40' },
      ],
      exitConditions: [
        { indicator: 'RSI', operator: 'greater_than', value: '60' },
      ],
    },
    riskParameters: {
      maxPositionSize: 20000,
      stopLossPercent: 3,
      takeProfitPercent: 6,
      maxDailyLoss: 5000,
      maxOpenPositions: 3,
    },
    expectedReturn: '12-18%',
    winRate: '55-65%',
    difficulty: 'beginner',
    tags: ['RSI', 'Mean Reversion', 'Beginner Friendly'],
  },
  {
    id: 'ma-crossover',
    name: 'Moving Average Crossover',
    description: 'Classic trend-following strategy. Buy when fast MA (50) crosses above slow MA (200), sell when it crosses below. Works best in trending markets.',
    type: 'technical',
    symbols: ['RELIANCE', 'HDFCBANK', 'ICICIBANK'],
    timeframe: '1d',
    config: {
      indicators: [
        { type: 'SMA', period: 50, field: 'close' },
        { type: 'SMA', period: 200, field: 'close' },
      ],
      entryConditions: [
        { indicator: 'SMA', operator: 'crosses_above', value: 'SMA' },
      ],
      exitConditions: [
        { indicator: 'SMA', operator: 'crosses_below', value: 'SMA' },
      ],
    },
    riskParameters: {
      maxPositionSize: 25000,
      stopLossPercent: 4,
      takeProfitPercent: 10,
      maxDailyLoss: 8000,
      maxOpenPositions: 2,
    },
    expectedReturn: '15-25%',
    winRate: '45-55%',
    difficulty: 'beginner',
    tags: ['Moving Average', 'Trend Following', 'Golden Cross'],
  },
  {
    id: 'bollinger-breakout',
    name: 'Bollinger Bands Breakout',
    description: 'Buy when price breaks above upper Bollinger Band (momentum), sell when it falls below lower band. Captures strong trends.',
    type: 'technical',
    symbols: ['TCS', 'INFY', 'WIPRO'],
    timeframe: '1h',
    config: {
      indicators: [
        { type: 'BB', period: 20, field: 'close' },
      ],
      entryConditions: [
        { indicator: 'price', operator: 'greater_than', value: 'BB_UPPER' },
      ],
      exitConditions: [
        { indicator: 'price', operator: 'less_than', value: 'BB_LOWER' },
      ],
    },
    riskParameters: {
      maxPositionSize: 15000,
      stopLossPercent: 2.5,
      takeProfitPercent: 5,
      maxDailyLoss: 6000,
      maxOpenPositions: 4,
    },
    expectedReturn: '18-28%',
    winRate: '50-60%',
    difficulty: 'intermediate',
    tags: ['Bollinger Bands', 'Breakout', 'Volatility'],
  },
  {
    id: 'macd-momentum',
    name: 'MACD Momentum Strategy',
    description: 'Buy when MACD line crosses above signal line (bullish momentum), sell when it crosses below. Great for catching trend changes.',
    type: 'technical',
    symbols: ['RELIANCE', 'TCS', 'HDFCBANK'],
    timeframe: '4h',
    config: {
      indicators: [
        { type: 'MACD', period: 12, field: 'close' },
      ],
      entryConditions: [
        { indicator: 'MACD', operator: 'crosses_above', value: '0' },
      ],
      exitConditions: [
        { indicator: 'MACD', operator: 'crosses_below', value: '0' },
      ],
    },
    riskParameters: {
      maxPositionSize: 18000,
      stopLossPercent: 3.5,
      takeProfitPercent: 7,
      maxDailyLoss: 7000,
      maxOpenPositions: 3,
    },
    expectedReturn: '14-22%',
    winRate: '52-62%',
    difficulty: 'intermediate',
    tags: ['MACD', 'Momentum', 'Trend Change'],
  },
  {
    id: 'multi-indicator-combo',
    name: 'Multi-Indicator Combo',
    description: 'Advanced strategy combining RSI, EMA, and MACD. Buy when all indicators align bullish. Higher accuracy but fewer signals.',
    type: 'technical',
    symbols: ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK'],
    timeframe: '1d',
    config: {
      indicators: [
        { type: 'RSI', period: 14, field: 'close' },
        { type: 'EMA', period: 20, field: 'close' },
        { type: 'MACD', period: 12, field: 'close' },
      ],
      entryConditions: [
        { indicator: 'RSI', operator: 'less_than', value: '45' },
        { indicator: 'price', operator: 'greater_than', value: 'EMA' },
        { indicator: 'MACD', operator: 'greater_than', value: '0' },
      ],
      exitConditions: [
        { indicator: 'RSI', operator: 'greater_than', value: '65' },
      ],
    },
    riskParameters: {
      maxPositionSize: 30000,
      stopLossPercent: 2,
      takeProfitPercent: 8,
      maxDailyLoss: 10000,
      maxOpenPositions: 2,
    },
    expectedReturn: '20-35%',
    winRate: '60-70%',
    difficulty: 'advanced',
    tags: ['Multi-Indicator', 'High Accuracy', 'Advanced'],
  },
];

export function getTemplateById(id: string): StrategyTemplate | undefined {
  return STRATEGY_TEMPLATES.find(t => t.id === id);
}

export function getTemplatesByDifficulty(difficulty: 'beginner' | 'intermediate' | 'advanced'): StrategyTemplate[] {
  return STRATEGY_TEMPLATES.filter(t => t.difficulty === difficulty);
}

export function getAllTemplates(): StrategyTemplate[] {
  return STRATEGY_TEMPLATES;
}
