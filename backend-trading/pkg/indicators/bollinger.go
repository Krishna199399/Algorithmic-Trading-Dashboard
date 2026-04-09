package indicators

import "math"

// BollingerBands represents a Bollinger Bands indicator
type BollingerBands struct {
	Period         int
	StdDevMultiple float64
}

// NewBollingerBands creates a new Bollinger Bands indicator
func NewBollingerBands(period int, stdDev float64) *BollingerBands {
	return &BollingerBands{
		Period:         period,
		StdDevMultiple: stdDev,
	}
}

// Name returns the indicator name
func (b *BollingerBands) Name() string {
	return "BollingerBands"
}

// BollingerResult contains upper, middle, and lower bands
type BollingerResult struct {
	Upper  []float64
	Middle []float64
	Lower  []float64
}

// CalculateFull computes all three Bollinger Bands
func (b *BollingerBands) CalculateFull(data []OHLCV) *BollingerResult {
	sma := NewSMA(b.Period).Calculate(data)

	upper := make([]float64, len(data))
	lower := make([]float64, len(data))

	for i := b.Period - 1; i < len(data); i++ {
		// Calculate standard deviation
		variance := 0.0
		for j := 0; j < b.Period; j++ {
			diff := data[i-j].Close - sma[i]
			variance += diff * diff
		}
		stdDev := math.Sqrt(variance / float64(b.Period))

		upper[i] = sma[i] + (b.StdDevMultiple * stdDev)
		lower[i] = sma[i] - (b.StdDevMultiple * stdDev)
	}

	return &BollingerResult{
		Upper:  upper,
		Middle: sma,
		Lower:  lower,
	}
}

// Calculate computes just the middle band (SMA)
func (b *BollingerBands) Calculate(data []OHLCV) []float64 {
	return b.CalculateFull(data).Middle
}
