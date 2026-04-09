package order

import "time"

// OrderType defines the type of order
type OrderType string

// OrderSide defines the side of the order
type OrderSide string

// OrderStatus defines the status of the order
type OrderStatus string

// TimeInForce defines how long the order remains active
type TimeInForce string

const (
	Market    OrderType = "market"
	Limit     OrderType = "limit"
	Stop      OrderType = "stop"
	StopLimit OrderType = "stop_limit"
)

const (
	Buy  OrderSide = "buy"
	Sell OrderSide = "sell"
)

const (
	Pending         OrderStatus = "pending"
	Submitted       OrderStatus = "submitted"
	PartiallyFilled OrderStatus = "partially_filled"
	Filled          OrderStatus = "filled"
	Cancelled       OrderStatus = "cancelled"
	Rejected        OrderStatus = "rejected"
)

const (
	Day TimeInForce = "day"
	GTC TimeInForce = "gtc" // Good Till Cancelled
	IOC TimeInForce = "ioc" // Immediate Or Cancel
	FOK TimeInForce = "fok" // Fill Or Kill
)

// Order represents a trading order
type Order struct {
	ID             string      `json:"id"`
	UserID         string      `json:"user_id"`
	PortfolioID    string      `json:"portfolio_id"`
	StrategyID     string      `json:"strategy_id"`
	Symbol         string      `json:"symbol"`
	Side           OrderSide   `json:"side"`
	Type           OrderType   `json:"type"`
	Quantity       float64     `json:"quantity"`
	FilledQuantity float64     `json:"filled_quantity"`
	LimitPrice     float64     `json:"limit_price"`
	StopPrice      float64     `json:"stop_price"`
	AvgFillPrice   float64     `json:"avg_fill_price"`
	Status         OrderStatus `json:"status"`
	TimeInForce    TimeInForce `json:"time_in_force"`
	CreatedAt      time.Time   `json:"created_at"`
	SubmittedAt    time.Time   `json:"submitted_at"`
	FilledAt       time.Time   `json:"filled_at"`
	CancelledAt    time.Time   `json:"cancelled_at"`
}

// OrderRequest represents a request to create an order
type OrderRequest struct {
	PortfolioID string      `json:"portfolio_id"`
	StrategyID  string      `json:"strategy_id"`
	Symbol      string      `json:"symbol"`
	Side        OrderSide   `json:"side"`
	Type        OrderType   `json:"type"`
	Quantity    float64     `json:"quantity"`
	LimitPrice  float64     `json:"limit_price"`
	StopPrice   float64     `json:"stop_price"`
	TimeInForce TimeInForce `json:"time_in_force"`
}
