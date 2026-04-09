package indicators

// RSI represents a Relative Strength Index indicator
type RSI struct {
	Period int
}

// NewRSI creates a new RSI indicator
func NewRSI(period int) *RSI {
	return &RSI{Period: period}
}

// Name returns the indicator name
func (r *RSI) Name() string {
	return "RSI"
}

// Calculate computes the Relative Strength Index
func (r *RSI) Calculate(data []OHLCV) []float64 {
	if len(data) < r.Period+1 {
		return []float64{}
	}

	result := make([]float64, len(data))
	gains := make([]float64, len(data))
	losses := make([]float64, len(data))

	// Calculate price changes
	for i := 1; i < len(data); i++ {
		change := data[i].Close - data[i-1].Close
		if change > 0 {
			gains[i] = change
		} else {
			losses[i] = -change
		}
	}

	// Calculate average gains and losses
	avgGain := 0.0
	avgLoss := 0.0
	for i := 1; i <= r.Period; i++ {
		avgGain += gains[i]
		avgLoss += losses[i]
	}
	avgGain /= float64(r.Period)
	avgLoss /= float64(r.Period)

	// Calculate RSI
	for i := r.Period; i < len(data); i++ {
		if i > r.Period {
			avgGain = (avgGain*float64(r.Period-1) + gains[i]) / float64(r.Period)
			avgLoss = (avgLoss*float64(r.Period-1) + losses[i]) / float64(r.Period)
		}

		if avgLoss == 0 {
			result[i] = 100
		} else {
			rs := avgGain / avgLoss
			result[i] = 100 - (100 / (1 + rs))
		}
	}

	return result
}
