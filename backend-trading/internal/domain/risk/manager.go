package risk

import (
	"context"
	"errors"

	"github.com/algotrading/trading-engine/internal/domain/order"
)

// Manager manages risk
type Manager struct {
	limits RiskLimits
}

// NewManager creates a new risk manager
func NewManager(limits RiskLimits) *Manager {
	return &Manager{limits: limits}
}

// CheckOrder checks if an order passes risk checks
func (m *Manager) CheckOrder(ctx context.Context, ord *order.Order, portfolio *Portfolio) (*RiskCheck, error) {
	metrics := m.calculateMetrics(portfolio)

	// Check position size
	orderValue := ord.Quantity * ord.LimitPrice
	if orderValue > m.limits.MaxPositionSize {
		return &RiskCheck{
			Passed:  false,
			Reason:  "Order exceeds max position size",
			Metrics: metrics,
		}, nil
	}

	// Check available capital
	if orderValue > metrics.AvailableCapital {
		return &RiskCheck{
			Passed:  false,
			Reason:  "Insufficient capital",
			Metrics: metrics,
		}, nil
	}

	// Check daily loss limit
	if metrics.DailyPnL < -m.limits.MaxDailyLoss {
		return &RiskCheck{
			Passed:  false,
			Reason:  "Daily loss limit exceeded",
			Metrics: metrics,
		}, nil
	}

	// Check drawdown
	if metrics.CurrentDrawdown > m.limits.MaxDrawdown {
		return &RiskCheck{
			Passed:  false,
			Reason:  "Max drawdown exceeded",
			Metrics: metrics,
		}, nil
	}

	// Check concentration
	newConcentration := (orderValue / metrics.PortfolioValue) * 100
	if newConcentration > m.limits.MaxConcentration {
		return &RiskCheck{
			Passed:  false,
			Reason:  "Position concentration too high",
			Metrics: metrics,
		}, nil
	}

	return &RiskCheck{
		Passed:  true,
		Reason:  "All risk checks passed",
		Metrics: metrics,
	}, nil
}

// calculateMetrics calculates risk metrics
func (m *Manager) calculateMetrics(portfolio *Portfolio) RiskMetrics {
	metrics := RiskMetrics{
		PortfolioValue:   portfolio.CurrentCapital,
		AvailableCapital: portfolio.CurrentCapital,
		DailyPnL:         portfolio.TotalPnL,
	}

	// Calculate total exposure
	for _, position := range portfolio.Positions {
		positionValue := position.Quantity * position.CurrentPrice
		metrics.TotalExposure += positionValue
		metrics.AvailableCapital -= positionValue

		if positionValue > metrics.LargestPosition {
			metrics.LargestPosition = positionValue
		}
	}

	// Calculate concentration
	if metrics.PortfolioValue > 0 {
		metrics.ConcentrationRatio = (metrics.LargestPosition / metrics.PortfolioValue) * 100
	}

	// Calculate current risk
	if metrics.PortfolioValue > 0 {
		metrics.CurrentRisk = (metrics.TotalExposure / metrics.PortfolioValue) * 100
	}

	// Calculate drawdown
	if portfolio.InitialCapital > 0 {
		peak := portfolio.InitialCapital
		if portfolio.CurrentCapital > peak {
			peak = portfolio.CurrentCapital
		}
		metrics.CurrentDrawdown = ((peak - portfolio.CurrentCapital) / peak) * 100
	}

	return metrics
}

// CalculatePositionSize calculates optimal position size
func (m *Manager) CalculatePositionSize(ctx context.Context, price float64, riskPercent float64, stopLoss float64, capital float64) (float64, error) {
	if price <= 0 {
		return 0, errors.New("price must be positive")
	}
	if riskPercent <= 0 || riskPercent > 100 {
		return 0, errors.New("risk percent must be between 0 and 100")
	}
	if stopLoss <= 0 || stopLoss > 100 {
		return 0, errors.New("stop loss must be between 0 and 100")
	}
	if capital <= 0 {
		return 0, errors.New("capital must be positive")
	}

	// Risk per trade = Capital * Risk%
	riskAmount := capital * (riskPercent / 100)

	// Risk per share = Entry Price * Stop Loss%
	riskPerShare := price * (stopLoss / 100)

	if riskPerShare == 0 {
		return 0, errors.New("risk per share cannot be zero")
	}

	// Position Size = Risk Amount / Risk Per Share
	return riskAmount / riskPerShare, nil
}

// ValidateRiskLimits validates risk limits
func (m *Manager) ValidateRiskLimits(limits RiskLimits) error {
	if limits.MaxPositionSize <= 0 {
		return errors.New("max position size must be positive")
	}
	if limits.MaxDailyLoss <= 0 {
		return errors.New("max daily loss must be positive")
	}
	if limits.MaxDrawdown <= 0 || limits.MaxDrawdown > 100 {
		return errors.New("max drawdown must be between 0 and 100")
	}
	if limits.MaxConcentration <= 0 || limits.MaxConcentration > 100 {
		return errors.New("max concentration must be between 0 and 100")
	}
	return nil
}

// GetRiskMetrics returns current risk metrics
func (m *Manager) GetRiskMetrics(ctx context.Context, portfolio *Portfolio) RiskMetrics {
	return m.calculateMetrics(portfolio)
}
