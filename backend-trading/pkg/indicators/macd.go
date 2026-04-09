package indicators

// MACD represents a Moving Average Convergence Divergence indicator
type MACD struct {
	FastPeriod   int
	SlowPeriod   int
	SignalPeriod int
}

// NewMACD creates a new MACD indicator
func NewMACD(fast, slow, signal int) *MACD {
	return &MACD{
		FastPeriod:   fast,
		SlowPeriod:   slow,
		SignalPeriod: signal,
	}
}

// Name returns the indicator name
func (m *MACD) Name() string {
	return "MACD"
}

// MACDResult contains MACD line, signal line, and histogram
type MACDResult struct {
	MACD      []float64
	Signal    []float64
	Histogram []float64
}

// CalculateFull computes MACD, signal line, and histogram
func (m *MACD) CalculateFull(data []OHLCV) *MACDResult {
	fastEMA := NewEMA(m.FastPeriod).Calculate(data)
	slowEMA := NewEMA(m.SlowPeriod).Calculate(data)

	macdLine := make([]float64, len(data))
	for i := 0; i < len(data); i++ {
		macdLine[i] = fastEMA[i] - slowEMA[i]
	}

	// Create OHLCV data for signal line
	signalData := make([]OHLCV, len(macdLine))
	for i := 0; i < len(macdLine); i++ {
		signalData[i] = OHLCV{Close: macdLine[i]}
	}

	signalLine := NewEMA(m.SignalPeriod).Calculate(signalData)

	histogram := make([]float64, len(data))
	for i := 0; i < len(data); i++ {
		histogram[i] = macdLine[i] - signalLine[i]
	}

	return &MACDResult{
		MACD:      macdLine,
		Signal:    signalLine,
		Histogram: histogram,
	}
}

// Calculate computes just the MACD line
func (m *MACD) Calculate(data []OHLCV) []float64 {
	return m.CalculateFull(data).MACD
}
