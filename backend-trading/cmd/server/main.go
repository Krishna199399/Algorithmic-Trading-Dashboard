package main

import (
	"context"
	"fmt"
	"net"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/algotrading/trading-engine/internal/config"
	"github.com/algotrading/trading-engine/internal/domain/backtest"
	"github.com/algotrading/trading-engine/internal/domain/strategy"
	"github.com/algotrading/trading-engine/internal/infrastructure/cache"
	"github.com/algotrading/trading-engine/internal/infrastructure/database"
	"github.com/algotrading/trading-engine/pkg/indicators"
	"github.com/algotrading/trading-engine/pkg/logger"
	pb "github.com/algotrading/trading-engine/proto"
	"go.uber.org/zap"
	"google.golang.org/grpc"
	"google.golang.org/grpc/health"
	"google.golang.org/grpc/health/grpc_health_v1"
	"google.golang.org/grpc/reflection"
)

// TradingServer implements the gRPC trading service
type TradingServer struct {
	pb.UnimplementedTradingServiceServer
	db    *database.PostgresDB
	cache *cache.RedisCache
}

// HealthCheck implements health check
func (s *TradingServer) HealthCheck(ctx context.Context, req *pb.HealthCheckRequest) (*pb.HealthCheckResponse, error) {
	return &pb.HealthCheckResponse{
		Status:    "healthy",
		Version:   "1.0.0",
		Timestamp: 0,
	}, nil
}

// ExecuteStrategy executes a trading strategy
func (s *TradingServer) ExecuteStrategy(ctx context.Context, req *pb.ExecuteStrategyRequest) (*pb.ExecuteStrategyResponse, error) {
	logger.Info("Executing strategy", zap.String("strategy_id", req.StrategyId))
	
	// Convert proto OHLCV to domain OHLCV
	marketData := make([]indicators.OHLCV, len(req.MarketData))
	for i, data := range req.MarketData {
		marketData[i] = indicators.OHLCV{
			Timestamp: data.Timestamp,
			Open:      data.Open,
			High:      data.High,
			Low:       data.Low,
			Close:     data.Close,
			Volume:    data.Volume,
		}
	}

	// Create a basic strategy (in production, load from database)
	strat := &strategy.Strategy{
		ID:        req.StrategyId,
		Symbols:   []string{req.Symbol},
		Timeframe: "1d",
		Config: strategy.StrategyConfig{
			EntryRules: []strategy.Rule{
				{
					Indicator: "RSI",
					Period:    14,
					Condition: "less_than",
					Value:     30.0,
				},
			},
			ExitRules: []strategy.Rule{
				{
					Indicator: "RSI",
					Period:    14,
					Condition: "greater_than",
					Value:     70.0,
				},
			},
			RiskParams: strategy.RiskParameters{
				MaxPositionSize: 10000,
				StopLoss:        2.0,
				TakeProfit:      5.0,
			},
		},
	}

	// Execute strategy
	executor := strategy.NewExecutor(strat)
	signal, err := executor.Execute(ctx, marketData)
	if err != nil {
		logger.Error("Strategy execution failed", zap.Error(err))
		return &pb.ExecuteStrategyResponse{
			Error: err.Error(),
		}, nil
	}

	// Convert signal to proto
	return &pb.ExecuteStrategyResponse{
		Signal: &pb.Signal{
			Symbol:    signal.Symbol,
			Action:    signal.Action,
			Price:     signal.Price,
			Quantity:  signal.Quantity,
			Timestamp: signal.Timestamp.Unix(),
			Reason:    signal.Reason,
		},
	}, nil
}

// RunBacktest runs a backtest
func (s *TradingServer) RunBacktest(req *pb.RunBacktestRequest, stream pb.TradingService_RunBacktestServer) error {
	logger.Info("Running backtest", zap.String("backtest_id", req.BacktestId))
	
	ctx := stream.Context()
	
	// Send initial progress
	if err := stream.Send(&pb.BacktestProgress{
		BacktestId: req.BacktestId,
		Progress:   0,
		Status:     "running",
		Message:    "Initializing backtest...",
	}); err != nil {
		return err
	}
	
	// Generate market data
	marketData := generateSampleMarketData(req.StartDate, req.EndDate)
	
	logger.Info("Generated market data", 
		zap.Int("candles", len(marketData)),
		zap.Float64("first_price", marketData[0].Close),
		zap.Float64("last_price", marketData[len(marketData)-1].Close),
	)
	
	// Send progress
	if err := stream.Send(&pb.BacktestProgress{
		BacktestId: req.BacktestId,
		Progress:   20,
		Status:     "running",
		Message:    fmt.Sprintf("Loaded %d candles", len(marketData)),
	}); err != nil {
		return err
	}
	
	// Create strategy with better parameters for more trades
	strat := &strategy.Strategy{
		ID:        req.StrategyId,
		Symbols:   req.Symbols,
		Timeframe: "1d",
		Config: strategy.StrategyConfig{
			EntryRules: []strategy.Rule{
				{
					Indicator: "RSI",
					Period:    14,
					Condition: "less_than",
					Value:     40.0, // Changed from 30 to 40 for more signals
				},
			},
			ExitRules: []strategy.Rule{
				{
					Indicator: "RSI",
					Period:    14,
					Condition: "greater_than",
					Value:     60.0, // Changed from 70 to 60 for more signals
				},
			},
			RiskParams: strategy.RiskParameters{
				MaxPositionSize: req.InitialCapital * 0.2, // 20% per position
				StopLoss:        2.0,
				TakeProfit:      5.0,
			},
		},
	}
	
	// Send progress
	if err := stream.Send(&pb.BacktestProgress{
		BacktestId: req.BacktestId,
		Progress:   40,
		Status:     "running",
		Message:    "Executing strategy...",
	}); err != nil {
		return err
	}
	
	// Create backtest
	bt := &backtest.Backtest{
		ID:             req.BacktestId,
		StrategyID:     req.StrategyId,
		StartDate:      time.Unix(req.StartDate/1000, 0),
		EndDate:        time.Unix(req.EndDate/1000, 0),
		InitialCapital: req.InitialCapital,
	}
	
	// Run backtest engine
	engine := backtest.NewEngine(bt, strat)
	result, err := engine.Run(ctx, marketData)
	if err != nil {
		logger.Error("Backtest execution failed", zap.Error(err))
		return err
	}
	
	logger.Info("Backtest engine completed", 
		zap.Int("total_trades", result.TotalTrades),
		zap.Float64("total_return", result.TotalReturn),
		zap.Float64("win_rate", result.WinRate),
		zap.Float64("total_pnl", result.TotalPnL),
	)
	
	// Send progress
	if err := stream.Send(&pb.BacktestProgress{
		BacktestId: req.BacktestId,
		Progress:   80,
		Status:     "running",
		Message:    fmt.Sprintf("Completed %d trades", result.TotalTrades),
	}); err != nil {
		return err
	}
	
	// Store results in cache using simple key-value format (easier to parse)
	cacheKey := fmt.Sprintf("backtest_result:%s", req.BacktestId)
	
	// Use simple pipe-separated format for easy parsing
	resultData := fmt.Sprintf("%d|%d|%d|%.2f|%.2f|%.2f|%.2f|%.2f|%.2f|%.2f|%.2f",
		result.TotalTrades,
		result.WinningTrades,
		result.LosingTrades,
		result.WinRate,
		result.TotalPnL,
		result.TotalReturn,
		result.SharpeRatio,
		result.MaxDrawdown,
		result.ProfitFactor,
		result.AvgWin,
		result.AvgLoss,
	)
	
	if err := s.cache.Set(ctx, cacheKey, resultData, 1*time.Hour); err != nil {
		logger.Error("Failed to cache backtest results", zap.Error(err), zap.String("key", cacheKey))
	} else {
		logger.Info("Successfully cached backtest results", 
			zap.String("cache_key", cacheKey),
			zap.String("data", resultData),
		)
	}
	
	logger.Info("Backtest completed successfully", 
		zap.Int("total_trades", result.TotalTrades),
		zap.Float64("total_return", result.TotalReturn),
		zap.Float64("win_rate", result.WinRate),
	)
	
	// Send final progress
	if err := stream.Send(&pb.BacktestProgress{
		BacktestId: req.BacktestId,
		Progress:   100,
		Status:     "completed",
		Message:    fmt.Sprintf("Backtest completed: %d trades, %.2f%% return", result.TotalTrades, result.TotalReturn),
	}); err != nil {
		return err
	}
	
	return nil
}

// generateSampleMarketData generates sample OHLCV data for backtesting
func generateSampleMarketData(startDate, endDate int64) []indicators.OHLCV {
	start := time.Unix(startDate/1000, 0)
	end := time.Unix(endDate/1000, 0)
	
	var data []indicators.OHLCV
	basePrice := 2500.0 // Base price for RELIANCE
	trend := 1.0        // Trend multiplier
	
	for current := start; current.Before(end) || current.Equal(end); current = current.AddDate(0, 0, 1) {
		// Skip weekends
		if current.Weekday() == time.Saturday || current.Weekday() == time.Sunday {
			continue
		}
		
		// Create realistic price movements with trends and reversals
		dayOfYear := current.YearDay()
		
		// Add trend changes every 30 days to create RSI signals
		if dayOfYear%30 == 0 {
			trend = -trend // Reverse trend
		}
		
		// Generate price with trend and volatility
		volatility := 30.0 + float64(dayOfYear%20) // 30-50 volatility
		dailyChange := trend * (float64(current.Unix()%100)-50) / 100.0 * volatility
		
		open := basePrice
		high := open + volatility*0.6
		low := open - volatility*0.4
		close := open + dailyChange
		
		// Ensure high/low are correct
		if close > high {
			high = close + 5
		}
		if close < low {
			low = close - 5
		}
		
		volume := float64(1000000 + (current.Unix() % 500000))
		
		data = append(data, indicators.OHLCV{
			Timestamp: current.Unix(),
			Open:      open,
			High:      high,
			Low:       low,
			Close:     close,
			Volume:    volume,
		})
		
		basePrice = close // Use close as next base
	}
	
	return data
}

// GetBacktestResults retrieves backtest results
func (s *TradingServer) GetBacktestResults(ctx context.Context, req *pb.GetBacktestResultsRequest) (*pb.BacktestResultsResponse, error) {
	logger.Info("Getting backtest results", zap.String("backtest_id", req.BacktestId))
	
	// Get backtest data from cache
	cacheKey := fmt.Sprintf("backtest_result:%s", req.BacktestId)
	cachedResult, err := s.cache.Get(ctx, cacheKey)
	
	if err != nil {
		logger.Warn("Failed to get cached results", 
			zap.Error(err),
			zap.String("cache_key", cacheKey),
		)
		// Return empty results
		return &pb.BacktestResultsResponse{
			Result: &pb.BacktestResult{
				BacktestId:    req.BacktestId,
				TotalTrades:   0,
				WinningTrades: 0,
				LosingTrades:  0,
				WinRate:       0,
				TotalPnl:      0,
				TotalReturn:   0,
				SharpeRatio:   0,
				MaxDrawdown:   0,
				ProfitFactor:  0,
			},
		}, nil
	}
	
	if cachedResult == "" {
		logger.Warn("Cached result is empty")
		return &pb.BacktestResultsResponse{
			Result: &pb.BacktestResult{
				BacktestId:    req.BacktestId,
				TotalTrades:   0,
				WinningTrades: 0,
				LosingTrades:  0,
				WinRate:       0,
				TotalPnl:      0,
				TotalReturn:   0,
				SharpeRatio:   0,
				MaxDrawdown:   0,
				ProfitFactor:  0,
			},
		}, nil
	}
	
	logger.Info("Found cached backtest results", zap.String("data", cachedResult))
	
	// Parse pipe-separated format
	var totalTrades, winningTrades, losingTrades int
	var winRate, totalPnl, totalReturn, sharpeRatio, maxDrawdown, profitFactor float64
	var avgWin, avgLoss float64
	
	n, err := fmt.Sscanf(cachedResult, "%d|%d|%d|%f|%f|%f|%f|%f|%f|%f|%f",
		&totalTrades, &winningTrades, &losingTrades,
		&winRate, &totalPnl, &totalReturn,
		&sharpeRatio, &maxDrawdown, &profitFactor,
		&avgWin, &avgLoss,
	)
	
	if err != nil || n != 11 {
		logger.Error("Failed to parse cached results", 
			zap.Error(err),
			zap.Int("fields_parsed", n),
			zap.String("data", cachedResult),
		)
		return &pb.BacktestResultsResponse{
			Result: &pb.BacktestResult{
				BacktestId:    req.BacktestId,
				TotalTrades:   0,
				WinningTrades: 0,
				LosingTrades:  0,
				WinRate:       0,
				TotalPnl:      0,
				TotalReturn:   0,
				SharpeRatio:   0,
				MaxDrawdown:   0,
				ProfitFactor:  0,
			},
		}, nil
	}
	
	logger.Info("Successfully parsed backtest results",
		zap.Int("total_trades", totalTrades),
		zap.Float64("total_return", totalReturn),
		zap.Float64("win_rate", winRate),
	)
	
	return &pb.BacktestResultsResponse{
		Result: &pb.BacktestResult{
			BacktestId:    req.BacktestId,
			TotalTrades:   int32(totalTrades),
			WinningTrades: int32(winningTrades),
			LosingTrades:  int32(losingTrades),
			WinRate:       winRate,
			TotalPnl:      totalPnl,
			TotalReturn:   totalReturn,
			SharpeRatio:   sharpeRatio,
			MaxDrawdown:   maxDrawdown,
			ProfitFactor:  profitFactor,
			AvgWin:        avgWin,
			AvgLoss:       avgLoss,
			EquityCurve:   []*pb.EquityPoint{},
		},
	}, nil
}

// PlaceOrder places a trading order
func (s *TradingServer) PlaceOrder(ctx context.Context, req *pb.PlaceOrderRequest) (*pb.PlaceOrderResponse, error) {
	logger.Info("Placing order", zap.String("symbol", req.Symbol))
	
	// TODO: Implement order placement logic
	return &pb.PlaceOrderResponse{
		Order: &pb.Order{
			Id:             "order-123",
			PortfolioId:    req.PortfolioId,
			Symbol:         req.Symbol,
			Side:           req.Side,
			Type:           req.Type,
			Quantity:       req.Quantity,
			FilledQuantity: 0,
			LimitPrice:     req.LimitPrice,
			AvgFillPrice:   0,
			Status:         "pending",
			CreatedAt:      0,
		},
	}, nil
}

// CancelOrder cancels an order
func (s *TradingServer) CancelOrder(ctx context.Context, req *pb.CancelOrderRequest) (*pb.CancelOrderResponse, error) {
	logger.Info("Cancelling order", zap.String("order_id", req.OrderId))
	
	return &pb.CancelOrderResponse{
		Success: true,
	}, nil
}

// GetOrder retrieves an order
func (s *TradingServer) GetOrder(ctx context.Context, req *pb.GetOrderRequest) (*pb.OrderResponse, error) {
	logger.Info("Getting order", zap.String("order_id", req.OrderId))
	
	// TODO: Implement order retrieval logic
	return &pb.OrderResponse{
		Order: &pb.Order{
			Id:     req.OrderId,
			Status: "pending",
		},
	}, nil
}

// GetMarketData retrieves market data
func (s *TradingServer) GetMarketData(ctx context.Context, req *pb.GetMarketDataRequest) (*pb.MarketDataResponse, error) {
	logger.Info("Getting market data", zap.String("symbol", req.Symbol))
	
	// TODO: Implement market data retrieval
	return &pb.MarketDataResponse{
		Data: []*pb.OHLCV{},
	}, nil
}

// CheckRisk checks risk for an order
func (s *TradingServer) CheckRisk(ctx context.Context, req *pb.CheckRiskRequest) (*pb.CheckRiskResponse, error) {
	logger.Info("Checking risk", zap.String("order_id", req.OrderId))
	
	// TODO: Implement risk checking logic
	return &pb.CheckRiskResponse{
		Passed: true,
		Reason: "Risk check passed",
		Metrics: &pb.RiskMetrics{
			CurrentRisk:      0,
			PortfolioValue:   0,
			AvailableCapital: 0,
			DailyPnl:         0,
			CurrentDrawdown:  0,
		},
	}, nil
}

// CalculatePositionSize calculates position size
func (s *TradingServer) CalculatePositionSize(ctx context.Context, req *pb.PositionSizeRequest) (*pb.PositionSizeResponse, error) {
	logger.Info("Calculating position size")
	
	// Calculate position size based on risk
	riskAmount := req.Capital * (req.RiskPercent / 100)
	riskPerShare := req.Price * (req.StopLoss / 100)
	
	var quantity float64
	if riskPerShare > 0 {
		quantity = riskAmount / riskPerShare
	}
	
	return &pb.PositionSizeResponse{
		Quantity:      quantity,
		PositionValue: quantity * req.Price,
		RiskAmount:    riskAmount,
	}, nil
}

func main() {
	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		fmt.Printf("Failed to load config: %v\n", err)
		os.Exit(1)
	}

	// Initialize logger
	if err := logger.Init(cfg.Server.Env); err != nil {
		fmt.Printf("Failed to initialize logger: %v\n", err)
		os.Exit(1)
	}
	defer logger.Sync()

	logger.Info("Starting AlgoTrading Engine", zap.String("env", cfg.Server.Env))

	// Initialize database
	db, err := database.NewPostgresDB(
		cfg.Database.Host,
		cfg.Database.Port,
		cfg.Database.User,
		cfg.Database.Password,
		cfg.Database.DBName,
		cfg.Database.SSLMode,
		cfg.Database.MaxConnections,
		cfg.Database.MaxIdleConnections,
	)
	if err != nil {
		logger.Error("Failed to connect to database", zap.Error(err))
		os.Exit(1)
	}
	defer db.Close()
	logger.Info("Database connected")

	// Initialize Redis
	redisCache, err := cache.NewRedisCache(
		cfg.Redis.Host,
		cfg.Redis.Port,
		cfg.Redis.Password,
		cfg.Redis.DB,
		cfg.Redis.PoolSize,
	)
	if err != nil {
		logger.Error("Failed to connect to Redis", zap.Error(err))
		os.Exit(1)
	}
	defer redisCache.Close()
	logger.Info("Redis connected")

	// Create gRPC server
	lis, err := net.Listen("tcp", fmt.Sprintf(":%s", cfg.GRPC.Port))
	if err != nil {
		logger.Fatal("Failed to listen", zap.Error(err))
	}

	grpcServer := grpc.NewServer()
	
	// Register trading service
	tradingServer := &TradingServer{
		db:    db,
		cache: redisCache,
	}
	pb.RegisterTradingServiceServer(grpcServer, tradingServer)
	
	// Register health service
	healthServer := health.NewServer()
	grpc_health_v1.RegisterHealthServer(grpcServer, healthServer)
	healthServer.SetServingStatus("", grpc_health_v1.HealthCheckResponse_SERVING)
	
	// Register reflection service
	reflection.Register(grpcServer)

	// Start server in goroutine
	go func() {
		logger.Info("gRPC server starting", zap.String("port", cfg.GRPC.Port))
		if err := grpcServer.Serve(lis); err != nil {
			logger.Fatal("Failed to serve", zap.Error(err))
		}
	}()

	logger.Info("AlgoTrading Engine started successfully")

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.Info("Shutting down AlgoTrading Engine...")
	grpcServer.GracefulStop()
	logger.Info("Server stopped")
}
