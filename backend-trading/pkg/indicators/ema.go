package indicators

// EMA represents an Exponential Moving Average indicator
type EMA struct {
	Period int
}

// NewEMA creates a new EMA indicator
func NewEMA(period int) *EMA {
	return &EMA{Period: period}
}

// Name returns the indicator name
func (e *EMA) Name() string {
	return "EMA"
}

// Calculate computes the Exponential Moving Average
func (e *EMA) Calculate(data []OHLCV) []float64 {
	if len(data) < e.Period {
		return []float64{}
	}

	result := make([]float64, len(data))
	multiplier := 2.0 / float64(e.Period+1)

	// First EMA is SMA
	sum := 0.0
	for i := 0; i < e.Period; i++ {
		sum += data[i].Close
	}
	result[e.Period-1] = sum / float64(e.Period)

	// Calculate EMA for rest
	for i := e.Period; i < len(data); i++ {
		result[i] = (data[i].Close-result[i-1])*multiplier + result[i-1]
	}

	return result
}
