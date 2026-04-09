package order

import (
	"context"
	"errors"
	"sync"
	"time"

	"github.com/google/uuid"
)

// Manager manages orders
type Manager struct {
	orders map[string]*Order
	mu     sync.RWMutex
}

// NewManager creates a new order manager
func NewManager() *Manager {
	return &Manager{
		orders: make(map[string]*Order),
	}
}

// CreateOrder creates a new order
func (m *Manager) CreateOrder(ctx context.Context, req *OrderRequest) (*Order, error) {
	// Validate order
	if err := m.validateOrder(req); err != nil {
		return nil, err
	}

	m.mu.Lock()
	defer m.mu.Unlock()

	order := &Order{
		ID:          uuid.New().String(),
		PortfolioID: req.PortfolioID,
		StrategyID:  req.StrategyID,
		Symbol:      req.Symbol,
		Side:        req.Side,
		Type:        req.Type,
		Quantity:    req.Quantity,
		LimitPrice:  req.LimitPrice,
		StopPrice:   req.StopPrice,
		TimeInForce: req.TimeInForce,
		Status:      Pending,
		CreatedAt:   time.Now(),
	}

	m.orders[order.ID] = order
	return order, nil
}

// validateOrder validates an order request
func (m *Manager) validateOrder(req *OrderRequest) error {
	if req.Symbol == "" {
		return errors.New("symbol is required")
	}
	if req.Quantity <= 0 {
		return errors.New("quantity must be positive")
	}
	if req.Type == Limit && req.LimitPrice <= 0 {
		return errors.New("limit price required for limit orders")
	}
	if req.Type == Stop && req.StopPrice <= 0 {
		return errors.New("stop price required for stop orders")
	}
	return nil
}

// SubmitOrder submits an order
func (m *Manager) SubmitOrder(ctx context.Context, orderID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	order, exists := m.orders[orderID]
	if !exists {
		return errors.New("order not found")
	}

	if order.Status != Pending {
		return errors.New("order already submitted")
	}

	order.Status = Submitted
	order.SubmittedAt = time.Now()
	return nil
}

// FillOrder fills an order
func (m *Manager) FillOrder(ctx context.Context, orderID string, fillPrice float64, fillQuantity float64) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	order, exists := m.orders[orderID]
	if !exists {
		return errors.New("order not found")
	}

	if order.Status != Submitted && order.Status != PartiallyFilled {
		return errors.New("order cannot be filled")
	}

	order.FilledQuantity += fillQuantity
	order.AvgFillPrice = ((order.AvgFillPrice * (order.FilledQuantity - fillQuantity)) +
		(fillPrice * fillQuantity)) / order.FilledQuantity

	if order.FilledQuantity >= order.Quantity {
		order.Status = Filled
		order.FilledAt = time.Now()
	} else {
		order.Status = PartiallyFilled
	}

	return nil
}

// CancelOrder cancels an order
func (m *Manager) CancelOrder(ctx context.Context, orderID string) error {
	m.mu.Lock()
	defer m.mu.Unlock()

	order, exists := m.orders[orderID]
	if !exists {
		return errors.New("order not found")
	}

	if order.Status == Filled {
		return errors.New("cannot cancel filled order")
	}

	order.Status = Cancelled
	order.CancelledAt = time.Now()
	return nil
}

// GetOrder retrieves an order
func (m *Manager) GetOrder(ctx context.Context, orderID string) (*Order, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	order, exists := m.orders[orderID]
	if !exists {
		return nil, errors.New("order not found")
	}
	return order, nil
}

// GetOrders retrieves all orders for a portfolio
func (m *Manager) GetOrders(ctx context.Context, portfolioID string) ([]*Order, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var orders []*Order
	for _, order := range m.orders {
		if order.PortfolioID == portfolioID {
			orders = append(orders, order)
		}
	}
	return orders, nil
}

// GetPendingOrders retrieves all pending orders
func (m *Manager) GetPendingOrders(ctx context.Context) ([]*Order, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()

	var orders []*Order
	for _, order := range m.orders {
		if order.Status == Pending || order.Status == Submitted {
			orders = append(orders, order)
		}
	}
	return orders, nil
}
