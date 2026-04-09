package risk

// RiskLimits defines risk management limits
type RiskLimits struct {
	MaxPositionSize  float64 `json:"max_position_size"`
	MaxPortfolioRisk float64 `json:"max_portfolio_risk"`
	MaxDailyLoss     float64 `json:"max_daily_loss"`
	MaxDrawdown      float64 `json:"max_drawdown"`
	MaxLeverage      float64 `json:"max_leverage"`
	MaxConcentration float64 `json:"max_concentration"` // Max % in single position
	RequiredMargin   float64 `json:"required_margin"`
}

// RiskCheck represents the result of a risk check
type RiskCheck struct {
	Passed  bool        `json:"passed"`
	Reason  string      `json:"reason"`
	Metrics RiskMetrics `json:"metrics"`
}

// RiskMetrics contains risk metrics
type RiskMetrics struct {
	CurrentRisk        float64 `json:"current_risk"`
	PortfolioValue     float64 `json:"portfolio_value"`
	TotalExposure      float64 `json:"total_exposure"`
	AvailableCapital   float64 `json:"available_capital"`
	UsedMargin         float64 `json:"used_margin"`
	DailyPnL           float64 `json:"daily_pnl"`
	CurrentDrawdown    float64 `json:"current_drawdown"`
	LargestPosition    float64 `json:"largest_position"`
	ConcentrationRatio float64 `json:"concentration_ratio"`
}

// Portfolio represents a trading portfolio
type Portfolio struct {
	ID             string     `json:"id"`
	InitialCapital float64    `json:"initial_capital"`
	CurrentCapital float64    `json:"current_capital"`
	TotalPnL       float64    `json:"total_pnl"`
	Positions      []Position `json:"positions"`
}

// Position represents a trading position
type Position struct {
	Symbol       string  `json:"symbol"`
	Quantity     float64 `json:"quantity"`
	CurrentPrice float64 `json:"current_price"`
	AvgPrice     float64 `json:"avg_price"`
}
