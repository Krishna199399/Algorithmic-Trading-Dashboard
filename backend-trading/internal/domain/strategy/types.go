package strategy

import (
	"encoding/json"
	"time"
)

// StrategyType defines the type of strategy
type StrategyType string

const (
	RuleBased StrategyType = "rule_based"
	CodeBased StrategyType = "code_based"
	MLBased   StrategyType = "ml_based"
)

// Strategy represents a trading strategy
type Strategy struct {
	ID          string         `json:"id"`
	UserID      string         `json:"user_id"`
	Name        string         `json:"name"`
	Type        StrategyType   `json:"type"`
	Config      StrategyConfig `json:"config"`
	Status      string         `json:"status"`
	Symbols     []string       `json:"symbols"`
	Timeframe   string         `json:"timeframe"`
	CreatedAt   time.Time      `json:"created_at"`
	UpdatedAt   time.Time      `json:"updated_at"`
}

// StrategyConfig holds the strategy configuration
type StrategyConfig struct {
	EntryRules []Rule         `json:"entry_rules"`
	ExitRules  []Rule         `json:"exit_rules"`
	RiskParams RiskParameters `json:"risk_parameters"`
}

// Rule represents a trading rule
type Rule struct {
	Indicator string      `json:"indicator"`
	Period    int         `json:"period"`
	Condition string      `json:"condition"`
	Value     interface{} `json:"value"`
}

// RiskParameters holds risk management parameters
type RiskParameters struct {
	MaxPositionSize float64 `json:"max_position_size"`
	StopLoss        float64 `json:"stop_loss"`
	TakeProfit      float64 `json:"take_profit"`
	MaxDrawdown     float64 `json:"max_drawdown"`
}

// Signal represents a trading signal
type Signal struct {
	Symbol    string    `json:"symbol"`
	Action    string    `json:"action"` // "buy", "sell", "hold"
	Price     float64   `json:"price"`
	Quantity  float64   `json:"quantity"`
	Timestamp time.Time `json:"timestamp"`
	Reason    string    `json:"reason"`
}

// MarshalJSON custom JSON marshaling for StrategyConfig
func (sc StrategyConfig) MarshalJSON() ([]byte, error) {
	type Alias StrategyConfig
	return json.Marshal(&struct {
		*Alias
	}{
		Alias: (*Alias)(&sc),
	})
}

// UnmarshalJSON custom JSON unmarshaling for StrategyConfig
func (sc *StrategyConfig) UnmarshalJSON(data []byte) error {
	type Alias StrategyConfig
	aux := &struct {
		*Alias
	}{
		Alias: (*Alias)(sc),
	}
	return json.Unmarshal(data, &aux)
}
