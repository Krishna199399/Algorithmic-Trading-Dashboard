package strategy

import (
	"context"
	"fmt"
	"time"

	"github.com/algotrading/trading-engine/pkg/indicators"
)

// Executor executes trading strategies
type Executor struct {
	strategy *Strategy
}

// NewExecutor creates a new strategy executor
func NewExecutor(strategy *Strategy) *Executor {
	return &Executor{strategy: strategy}
}

// Execute evaluates the strategy and generates a signal
func (e *Executor) Execute(ctx context.Context, marketData []indicators.OHLCV) (*Signal, error) {
	if len(marketData) == 0 {
		return &Signal{Action: "hold", Reason: "No market data"}, nil
	}

	// Check entry rules
	if e.checkEntryRules(marketData) {
		return e.generateBuySignal(marketData), nil
	}

	// Check exit rules
	if e.checkExitRules(marketData) {
		return e.generateSellSignal(marketData), nil
	}

	return &Signal{
		Symbol:    e.strategy.Symbols[0],
		Action:    "hold",
		Price:     marketData[len(marketData)-1].Close,
		Quantity:  0,
		Timestamp: time.Now(),
		Reason:    "No conditions met",
	}, nil
}

// checkEntryRules checks if all entry rules are satisfied
func (e *Executor) checkEntryRules(data []indicators.OHLCV) bool {
	if len(e.strategy.Config.EntryRules) == 0 {
		return false
	}

	for _, rule := range e.strategy.Config.EntryRules {
		if !e.evaluateRule(rule, data) {
			return false
		}
	}
	return true
}

// checkExitRules checks if any exit rule is satisfied
func (e *Executor) checkExitRules(data []indicators.OHLCV) bool {
	for _, rule := range e.strategy.Config.ExitRules {
		if e.evaluateRule(rule, data) {
			return true
		}
	}
	return false
}

// evaluateRule evaluates a single rule
func (e *Executor) evaluateRule(rule Rule, data []indicators.OHLCV) bool {
	var indicatorValues []float64

	switch rule.Indicator {
	case "SMA":
		sma := indicators.NewSMA(rule.Period)
		indicatorValues = sma.Calculate(data)
	case "EMA":
		ema := indicators.NewEMA(rule.Period)
		indicatorValues = ema.Calculate(data)
	case "RSI":
		rsi := indicators.NewRSI(rule.Period)
		indicatorValues = rsi.Calculate(data)
	case "MACD":
		macd := indicators.NewMACD(12, 26, 9)
		indicatorValues = macd.Calculate(data)
	case "PRICE":
		// Use close price
		indicatorValues = make([]float64, len(data))
		for i, bar := range data {
			indicatorValues[i] = bar.Close
		}
	default:
		return false
	}

	if len(indicatorValues) == 0 {
		return false
	}

	currentValue := indicatorValues[len(indicatorValues)-1]
	
	// Handle previous value for crossover conditions
	var previousValue float64
	if len(indicatorValues) > 1 {
		previousValue = indicatorValues[len(indicatorValues)-2]
	}

	return e.checkCondition(currentValue, previousValue, rule.Condition, rule.Value)
}

// checkCondition checks if a condition is met
func (e *Executor) checkCondition(current, previous float64, condition string, value interface{}) bool {
	var targetValue float64
	
	switch v := value.(type) {
	case float64:
		targetValue = v
	case int:
		targetValue = float64(v)
	case string:
		// Handle string comparisons (e.g., comparing with another indicator)
		return false
	default:
		return false
	}

	switch condition {
	case "greater_than", ">":
		return current > targetValue
	case "less_than", "<":
		return current < targetValue
	case "equals", "==":
		return current == targetValue
	case "greater_than_or_equal", ">=":
		return current >= targetValue
	case "less_than_or_equal", "<=":
		return current <= targetValue
	case "crosses_above":
		return previous <= targetValue && current > targetValue
	case "crosses_below":
		return previous >= targetValue && current < targetValue
	default:
		return false
	}
}

// generateBuySignal generates a buy signal
func (e *Executor) generateBuySignal(data []indicators.OHLCV) *Signal {
	currentPrice := data[len(data)-1].Close
	quantity := e.calculatePositionSize(currentPrice)

	return &Signal{
		Symbol:    e.strategy.Symbols[0],
		Action:    "buy",
		Price:     currentPrice,
		Quantity:  quantity,
		Timestamp: time.Now(),
		Reason:    "Entry rules satisfied",
	}
}

// generateSellSignal generates a sell signal
func (e *Executor) generateSellSignal(data []indicators.OHLCV) *Signal {
	currentPrice := data[len(data)-1].Close

	return &Signal{
		Symbol:    e.strategy.Symbols[0],
		Action:    "sell",
		Price:     currentPrice,
		Quantity:  0, // Sell all
		Timestamp: time.Now(),
		Reason:    "Exit rules satisfied",
	}
}

// calculatePositionSize calculates the position size based on risk parameters
func (e *Executor) calculatePositionSize(price float64) float64 {
	maxSize := e.strategy.Config.RiskParams.MaxPositionSize
	if price == 0 {
		return 0
	}
	return maxSize / price
}

// Validate validates the strategy configuration
func (e *Executor) Validate() error {
	if e.strategy == nil {
		return fmt.Errorf("strategy is nil")
	}
	if len(e.strategy.Symbols) == 0 {
		return fmt.Errorf("no symbols defined")
	}
	if len(e.strategy.Config.EntryRules) == 0 {
		return fmt.Errorf("no entry rules defined")
	}
	return nil
}
