package backtest

import "time"

// Backtest represents a backtesting configuration
type Backtest struct {
	ID             string    `json:"id"`
	StrategyID     string    `json:"strategy_id"`
	StartDate      time.Time `json:"start_date"`
	EndDate        time.Time `json:"end_date"`
	InitialCapital float64   `json:"initial_capital"`
	Symbols        []string  `json:"symbols"`
	Status         string    `json:"status"`
	Progress       int       `json:"progress"`
}

// BacktestResult contains the results of a backtest
type BacktestResult struct {
	BacktestID          string        `json:"backtest_id"`
	TotalTrades         int           `json:"total_trades"`
	WinningTrades       int           `json:"winning_trades"`
	LosingTrades        int           `json:"losing_trades"`
	WinRate             float64       `json:"win_rate"`
	TotalPnL            float64       `json:"total_pnl"`
	TotalReturn         float64       `json:"total_return"`
	SharpeRatio         float64       `json:"sharpe_ratio"`
	SortinoRatio        float64       `json:"sortino_ratio"`
	MaxDrawdown         float64       `json:"max_drawdown"`
	MaxDrawdownDuration int           `json:"max_drawdown_duration"`
	ProfitFactor        float64       `json:"profit_factor"`
	AvgWin              float64       `json:"avg_win"`
	AvgLoss             float64       `json:"avg_loss"`
	LargestWin          float64       `json:"largest_win"`
	LargestLoss         float64       `json:"largest_loss"`
	AvgTradeDuration    int           `json:"avg_trade_duration"`
	EquityCurve         []EquityPoint `json:"equity_curve"`
}

// EquityPoint represents a point on the equity curve
type EquityPoint struct {
	Date   time.Time `json:"date"`
	Equity float64   `json:"equity"`
}

// Trade represents a completed trade
type Trade struct {
	Symbol       string        `json:"symbol"`
	EntryTime    time.Time     `json:"entry_time"`
	EntryPrice   float64       `json:"entry_price"`
	ExitTime     time.Time     `json:"exit_time"`
	ExitPrice    float64       `json:"exit_price"`
	Quantity     float64       `json:"quantity"`
	Side         string        `json:"side"`
	PnL          float64       `json:"pnl"`
	PnLPercent   float64       `json:"pnl_percent"`
	Commission   float64       `json:"commission"`
	Duration     time.Duration `json:"duration"`
}

// Position represents an open position
type Position struct {
	Symbol     string    `json:"symbol"`
	EntryTime  time.Time `json:"entry_time"`
	EntryPrice float64   `json:"entry_price"`
	Quantity   float64   `json:"quantity"`
	Side       string    `json:"side"`
}
