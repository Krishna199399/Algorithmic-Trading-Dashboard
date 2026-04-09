package indicators

// SMA represents a Simple Moving Average indicator
type SMA struct {
	Period int
}

// NewSMA creates a new SMA indicator
func NewSMA(period int) *SMA {
	return &SMA{Period: period}
}

// Name returns the indicator name
func (s *SMA) Name() string {
	return "SMA"
}

// Calculate computes the Simple Moving Average
func (s *SMA) Calculate(data []OHLCV) []float64 {
	if len(data) < s.Period {
		return []float64{}
	}

	result := make([]float64, len(data))

	for i := s.Period - 1; i < len(data); i++ {
		sum := 0.0
		for j := 0; j < s.Period; j++ {
			sum += data[i-j].Close
		}
		result[i] = sum / float64(s.Period)
	}

	return result
}
