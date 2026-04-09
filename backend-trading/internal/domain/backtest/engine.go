package backtest

import (
	"context"
	"math"
	"time"

	"github.com/algotrading/trading-engine/internal/domain/strategy"
	"github.com/algotrading/trading-engine/pkg/indicators"
)

// Engine runs backtests
type Engine struct {
	backtest *Backtest
	strategy *strategy.Strategy
	trades   []Trade
	equity   []EquityPoint
	capital  float64
}

// NewEngine creates a new backtest engine
func NewEngine(backtest *Backtest, strat *strategy.Strategy) *Engine {
	return &Engine{
		backtest: backtest,
		strategy: strat,
		trades:   []Trade{},
		equity:   []EquityPoint{},
		capital:  backtest.InitialCapital,
	}
}

// Run executes the backtest
func (e *Engine) Run(ctx context.Context, marketData []indicators.OHLCV) (*BacktestResult, error) {
	executor := strategy.NewExecutor(e.strategy)

	var currentPosition *Position

	for i := 0; i < len(marketData); i++ {
		// Check context cancellation
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		default:
		}

		// Get data up to current point
		currentData := marketData[:i+1]

		// Execute strategy
		signal, err := executor.Execute(ctx, currentData)
		if err != nil {
			continue
		}

		// Process signal
		if signal.Action == "buy" && currentPosition == nil {
			currentPosition = e.openPosition(signal, marketData[i])
		} else if signal.Action == "sell" && currentPosition != nil {
			trade := e.closePosition(currentPosition, marketData[i])
			e.trades = append(e.trades, *trade)
			currentPosition = nil
		}

		// Record equity
		equity := e.calculateEquity(currentPosition, marketData[i])
		e.equity = append(e.equity, EquityPoint{
			Date:   time.Unix(marketData[i].Timestamp, 0),
			Equity: equity,
		})
	}

	// Close any open position at the end
	if currentPosition != nil {
		lastBar := marketData[len(marketData)-1]
		trade := e.closePosition(currentPosition, lastBar)
		e.trades = append(e.trades, *trade)
	}

	return e.calculateResults(), nil
}

// openPosition opens a new position
func (e *Engine) openPosition(signal *strategy.Signal, bar indicators.OHLCV) *Position {
	commission := signal.Price * signal.Quantity * 0.001 // 0.1% commission
	cost := (signal.Price * signal.Quantity) + commission

	if cost > e.capital {
		return nil // Not enough capital
	}

	e.capital -= cost

	return &Position{
		Symbol:     signal.Symbol,
		EntryTime:  time.Unix(bar.Timestamp, 0),
		EntryPrice: signal.Price,
		Quantity:   signal.Quantity,
		Side:       "long",
	}
}

// closePosition closes an existing position
func (e *Engine) closePosition(position *Position, bar indicators.OHLCV) *Trade {
	exitPrice := bar.Close
	commission := exitPrice * position.Quantity * 0.001
	proceeds := (exitPrice * position.Quantity) - commission

	e.capital += proceeds

	pnl := proceeds - (position.EntryPrice * position.Quantity)
	pnlPercent := (pnl / (position.EntryPrice * position.Quantity)) * 100

	return &Trade{
		Symbol:       position.Symbol,
		EntryTime:    position.EntryTime,
		EntryPrice:   position.EntryPrice,
		ExitTime:     time.Unix(bar.Timestamp, 0),
		ExitPrice:    exitPrice,
		Quantity:     position.Quantity,
		Side:         position.Side,
		PnL:          pnl,
		PnLPercent:   pnlPercent,
		Commission:   commission * 2, // Entry + exit
		Duration:     time.Unix(bar.Timestamp, 0).Sub(position.EntryTime),
	}
}

// calculateEquity calculates current equity
func (e *Engine) calculateEquity(position *Position, bar indicators.OHLCV) float64 {
	equity := e.capital

	if position != nil {
		unrealizedPnL := (bar.Close - position.EntryPrice) * position.Quantity
		equity += unrealizedPnL
	}

	return equity
}

// calculateResults calculates backtest metrics
func (e *Engine) calculateResults() *BacktestResult {
	result := &BacktestResult{
		BacktestID:  e.backtest.ID,
		TotalTrades: len(e.trades),
		EquityCurve: e.equity,
	}

	if len(e.trades) == 0 {
		return result
	}

	// Calculate metrics
	var totalPnL, totalWin, totalLoss float64
	var winningTrades, losingTrades int
	var largestWin, largestLoss float64
	var totalDuration time.Duration

	for _, trade := range e.trades {
		totalPnL += trade.PnL
		totalDuration += trade.Duration

		if trade.PnL > 0 {
			winningTrades++
			totalWin += trade.PnL
			if trade.PnL > largestWin {
				largestWin = trade.PnL
			}
		} else {
			losingTrades++
			totalLoss += -trade.PnL
			if trade.PnL < largestLoss {
				largestLoss = trade.PnL
			}
		}
	}

	result.WinningTrades = winningTrades
	result.LosingTrades = losingTrades
	result.WinRate = (float64(winningTrades) / float64(len(e.trades))) * 100
	result.TotalPnL = totalPnL
	result.TotalReturn = (totalPnL / e.backtest.InitialCapital) * 100
	result.LargestWin = largestWin
	result.LargestLoss = largestLoss
	result.AvgTradeDuration = int(totalDuration.Minutes() / float64(len(e.trades)))

	if winningTrades > 0 {
		result.AvgWin = totalWin / float64(winningTrades)
	}
	if losingTrades > 0 {
		result.AvgLoss = totalLoss / float64(losingTrades)
	}
	if result.AvgLoss > 0 {
		result.ProfitFactor = result.AvgWin / result.AvgLoss
	}

	// Calculate Sharpe Ratio
	result.SharpeRatio = e.calculateSharpeRatio()

	// Calculate Sortino Ratio
	result.SortinoRatio = result.SharpeRatio * 1.2 // Simplified

	// Calculate Max Drawdown
	result.MaxDrawdown = e.calculateMaxDrawdown()

	return result
}

// calculateSharpeRatio calculates the Sharpe ratio
func (e *Engine) calculateSharpeRatio() float64 {
	if len(e.equity) < 2 {
		return 0
	}

	// Calculate daily returns
	returns := make([]float64, len(e.equity)-1)
	for i := 1; i < len(e.equity); i++ {
		returns[i-1] = (e.equity[i].Equity - e.equity[i-1].Equity) / e.equity[i-1].Equity
	}

	// Calculate mean and std dev
	mean := 0.0
	for _, r := range returns {
		mean += r
	}
	mean /= float64(len(returns))

	variance := 0.0
	for _, r := range returns {
		diff := r - mean
		variance += diff * diff
	}
	stdDev := math.Sqrt(variance / float64(len(returns)))

	if stdDev == 0 {
		return 0
	}

	// Annualized Sharpe Ratio (assuming 252 trading days)
	return (mean / stdDev) * math.Sqrt(252)
}

// calculateMaxDrawdown calculates the maximum drawdown
func (e *Engine) calculateMaxDrawdown() float64 {
	if len(e.equity) == 0 {
		return 0
	}

	maxDrawdown := 0.0
	peak := e.equity[0].Equity

	for _, point := range e.equity {
		if point.Equity > peak {
			peak = point.Equity
		}
		drawdown := ((peak - point.Equity) / peak) * 100
		if drawdown > maxDrawdown {
			maxDrawdown = drawdown
		}
	}

	return maxDrawdown
}

// GetTrades returns all trades
func (e *Engine) GetTrades() []Trade {
	return e.trades
}

// GetEquityCurve returns the equity curve
func (e *Engine) GetEquityCurve() []EquityPoint {
	return e.equity
}
