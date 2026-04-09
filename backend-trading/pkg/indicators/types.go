package indicators

// OHLCV represents a candlestick bar with Open, High, Low, Close, Volume
type OHLCV struct {
	Timestamp int64   `json:"timestamp"`
	Open      float64 `json:"open"`
	High      float64 `json:"high"`
	Low       float64 `json:"low"`
	Close     float64 `json:"close"`
	Volume    float64 `json:"volume"`
}

// Indicator is the interface that all indicators must implement
type Indicator interface {
	Calculate(data []OHLCV) []float64
	Name() string
}
