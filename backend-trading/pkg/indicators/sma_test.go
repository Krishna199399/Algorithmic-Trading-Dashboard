package indicators

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestSMA_Calculate(t *testing.T) {
	data := []OHLCV{
		{Close: 10},
		{Close: 11},
		{Close: 12},
		{Close: 13},
		{Close: 14},
	}

	sma := NewSMA(3)
	result := sma.Calculate(data)

	assert.Equal(t, 5, len(result))
	assert.Equal(t, 0.0, result[0])
	assert.Equal(t, 0.0, result[1])
	assert.Equal(t, 11.0, result[2]) // (10+11+12)/3
	assert.Equal(t, 12.0, result[3]) // (11+12+13)/3
	assert.Equal(t, 13.0, result[4]) // (12+13+14)/3
}

func TestSMA_InsufficientData(t *testing.T) {
	data := []OHLCV{
		{Close: 10},
		{Close: 11},
	}

	sma := NewSMA(3)
	result := sma.Calculate(data)

	assert.Empty(t, result)
}

func TestSMA_Name(t *testing.T) {
	sma := NewSMA(20)
	assert.Equal(t, "SMA", sma.Name())
}

func BenchmarkSMA_Calculate(b *testing.B) {
	data := make([]OHLCV, 1000)
	for i := 0; i < 1000; i++ {
		data[i] = OHLCV{Close: float64(i)}
	}

	sma := NewSMA(20)

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		sma.Calculate(data)
	}
}
