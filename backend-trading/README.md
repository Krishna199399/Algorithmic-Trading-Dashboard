# AlgoTrading Golang Trading Engine

High-performance trading engine built with Go for strategy execution, backtesting, order management, and risk calculations.

## 🚀 Quick Start

### Prerequisites
- Go 1.21 or higher
- PostgreSQL 14+
- Redis 6+
- Protocol Buffers compiler (protoc)

### Installation

1. **Install Go** (if not already installed)
```bash
# macOS
brew install go

# Linux
wget https://go.dev/dl/go1.21.0.linux-amd64.tar.gz
sudo tar -C /usr/local -xzf go1.21.0.linux-amd64.tar.gz
export PATH=$PATH:/usr/local/go/bin
```

2. **Install Protocol Buffers**
```bash
# macOS
brew install protobuf

# Linux
sudo apt-get install protobuf-compiler
```

3. **Install Go plugins for protoc**
```bash
go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
```

4. **Initialize Go module**
```bash
cd backend-trading
go mod init github.com/yourusername/algotrading-engine
```

5. **Install dependencies**
```bash
go get -u google.golang.org/grpc
go get -u google.golang.org/protobuf
go get -u github.com/lib/pq
go get -u github.com/go-redis/redis/v8
go get -u github.com/spf13/viper
go get -u go.uber.org/zap
go get -u github.com/stretchr/testify
```

### Configuration

1. **Copy environment file**
```bash
cp .env.example .env
```

2. **Update configuration**
Edit `config/config.yaml`:
```yaml
server:
  port: "8080"
  env: "development"

database:
  host: "localhost"
  port: 5432
  user: "postgres"
  password: "Krishna@2004"
  dbname: "algotrading"

redis:
  host: "localhost"
  port: 6379
  password: ""

grpc:
  port: "50051"
```

### Build & Run

1. **Generate protobuf code**
```bash
make proto
```

2. **Build the application**
```bash
make build
```

3. **Run tests**
```bash
make test
```

4. **Run the server**
```bash
make run
```

The gRPC server will start on port 50051.

### Docker

1. **Build Docker image**
```bash
docker build -t algotrading-engine .
```

2. **Run with Docker Compose**
```bash
cd ..
docker-compose up backend-trading
```

## 📁 Project Structure

```
backend-trading/
├── cmd/
│   └── server/
│       └── main.go              # Application entry point
├── internal/
│   ├── api/                     # gRPC server
│   ├── domain/                  # Business logic
│   │   ├── strategy/            # Strategy execution
│   │   ├── backtest/            # Backtesting engine
│   │   ├── order/               # Order management
│   │   ├── risk/                # Risk management
│   │   └── portfolio/           # Portfolio tracking
│   ├── infrastructure/          # External services
│   │   ├── database/            # PostgreSQL
│   │   └── cache/               # Redis
│   ├── services/                # Application services
│   └── config/                  # Configuration
├── pkg/
│   ├── indicators/              # Technical indicators
│   │   ├── sma.go
│   │   ├── ema.go
│   │   ├── rsi.go
│   │   ├── macd.go
│   │   └── bollinger.go
│   ├── utils/                   # Utilities
│   └── logger/                  # Logging
├── proto/
│   └── trading.proto            # gRPC definitions
├── config/
│   └── config.yaml              # Configuration file
├── Dockerfile
├── Makefile
├── go.mod
└── README.md
```

## 🔧 Development

### Running Tests
```bash
# Run all tests
make test

# Run tests with coverage
go test -cover ./...

# Run specific test
go test -v ./pkg/indicators -run TestSMA

# Run benchmarks
go test -bench=. ./pkg/indicators
```

### Code Generation
```bash
# Generate protobuf code
make proto

# Format code
go fmt ./...

# Lint code
golangci-lint run
```

### Debugging
```bash
# Run with debug logging
go run cmd/server/main.go --log-level=debug

# Use delve debugger
dlv debug cmd/server/main.go
```

## 📊 Features

### Technical Indicators
- Simple Moving Average (SMA)
- Exponential Moving Average (EMA)
- Relative Strength Index (RSI)
- MACD (Moving Average Convergence Divergence)
- Bollinger Bands

### Strategy Execution
- Rule-based strategies
- Multiple entry/exit conditions
- Position sizing
- Signal generation

### Backtesting
- Historical data simulation
- Performance metrics calculation
- Equity curve generation
- Trade analysis

### Order Management
- Market, Limit, Stop, Stop-Limit orders
- Order status tracking
- Fill simulation
- Time-in-force options

### Risk Management
- Position size limits
- Daily loss limits
- Drawdown monitoring
- Portfolio risk calculation

## 🔌 gRPC API

### Available Services

1. **ExecuteStrategy** - Execute trading strategy
2. **RunBacktest** - Run backtest with progress streaming
3. **PlaceOrder** - Place trading order
4. **CheckRisk** - Validate risk before order
5. **GetMarketData** - Fetch historical data
6. **StreamMarketData** - Real-time market data stream

### Example Client (Node.js)

```typescript
import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';

const packageDefinition = protoLoader.loadSync('proto/trading.proto');
const tradingProto = grpc.loadPackageDefinition(packageDefinition).trading;

const client = new tradingProto.TradingService(
  'localhost:50051',
  grpc.credentials.createInsecure()
);

// Execute strategy
client.ExecuteStrategy({
  strategy_id: 'strategy-123',
  symbol: 'AAPL',
  market_data: [...]
}, (error, response) => {
  console.log(response.signal);
});
```

## 📈 Performance

### Benchmarks

```
BenchmarkSMA_Calculate-8         5000    250000 ns/op
BenchmarkEMA_Calculate-8         4000    300000 ns/op
BenchmarkRSI_Calculate-8         3000    400000 ns/op
BenchmarkMACD_Calculate-8        2000    600000 ns/op
```

### Optimization Tips

1. Use connection pooling for database
2. Cache frequently accessed data in Redis
3. Use goroutines for parallel processing
4. Profile with pprof to find bottlenecks

## 🐛 Troubleshooting

### Common Issues

**Issue**: `protoc: command not found`
```bash
# Install protoc
brew install protobuf  # macOS
sudo apt-get install protobuf-compiler  # Linux
```

**Issue**: `cannot find package`
```bash
# Download dependencies
go mod download
go mod tidy
```

**Issue**: Database connection failed
```bash
# Check PostgreSQL is running
pg_isready

# Verify credentials in config.yaml
```

**Issue**: Redis connection failed
```bash
# Check Redis is running
redis-cli ping

# Should return PONG
```

## 📚 Documentation

- [Complete Implementation Guide](../GOLANG_TRADING_ENGINE_IMPLEMENTATION.md)
- [API Documentation](./docs/API.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Contributing](./docs/CONTRIBUTING.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- [Go](https://go.dev/) - Programming language
- [gRPC](https://grpc.io/) - RPC framework
- [Protocol Buffers](https://protobuf.dev/) - Serialization
- [Viper](https://github.com/spf13/viper) - Configuration
- [Zap](https://github.com/uber-go/zap) - Logging

## 📞 Support

For questions or issues:
- Open an issue on GitHub
- Email: support@algotrading.com
- Discord: [Join our community](https://discord.gg/algotrading)

---

**Built with ❤️ for algorithmic traders**
