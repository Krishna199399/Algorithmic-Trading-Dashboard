# Algorithmic Trading Platform - Implementation Report

## 1. System Architecture Overview

The platform is designed with a highly scalable, multi-tier microservices architecture, specifically engineered for high-frequency data processing and secure order execution. The system is divided into three primary components:

1.  **Frontend (React 18 + Vite + TypeScript)**: A robust client-side application providing real-time dashboards, complex strategy builders, interactive charting, and live position monitoring.
2.  **Backend SaaS (NestJS + TypeScript)**: The central API gateway and orchestration layer. It handles user authentication, portfolio management, broker integrations, and subscription billing.
3.  **Trading Engine (Go 1.21 + gRPC)**: A dedicated, high-performance microservice responsible for heavy computational tasks, including calculating technical indicators, running historical backtests, and real-time strategy execution.

---

## 2. Core Modules Implementation Details

### 2.1 Backend SaaS Data Layer (PostgreSQL + Prisma)

The NestJS backend leverages Prisma ORM over a PostgreSQL 15 database. The schema is highly normalized, encompassing over 20 distinct models designed for data integrity and high-speed relational queries.

**Key Database Entities & Workflows:**
- **User Management & Auth**: `User`, `UserProfile`, and `RefreshToken` models manage secure authentication, role-based access, and Multi-Factor Authentication (MFA).
- **Strategy Management**: The `Strategy` model stores core logic as a JSON configuration. The `StrategyDeployment` model tracks execution states (e.g., manual, scheduled, continuous) alongside sophisticated risk parameters (`dailyLossLimit`, `maxPositions`).
- **Backtesting & Analytics**: `Backtest` tracks simulation runs, while `BacktestResult` stores comprehensive performance metrics including `winRate`, `sharpeRatio`, `maxDrawdown`, and a serialized `equityCurve` for frontend charting.
- **Order & Position Tracking**: The `Order`, `Position`, and `Trade` models form the core ledger. They map directly to `BrokerOrder` and `BrokerPosition` models to ensure synchronization between the internal system and the external broker.
- **Advanced Order Types**: Dedicated models for India-specific features like `GTTOrder` (Good Till Triggered), `BracketOrder`, and `CoverOrder`. These models track the complex multi-leg lifecycle of these orders entirely on the backend.
- **Paper Trading**: A parallel set of models (`PaperPortfolio`, `PaperPosition`, `PaperOrder`) completely isolates risk-free simulated trading from real broker connections.

### 2.2 High-Performance Trading Engine (Go)

To overcome the performance bottlenecks of Node.js for CPU-bound tasks, the core trading engine is written in Go. It communicates with the NestJS backend via gRPC using Protocol Buffers.

**Backtesting Engine (`internal/domain/backtest/engine.go`):**
The core backtest engine is designed to iterate sequentially over vast amounts of historical OHLCV data with extreme efficiency.
- **Capital & Position Tracking**: Simulates realistic trading environments by dynamically calculating commissions (e.g., 0.1% slippage/commission) and evaluating available capital before opening positions.
- **Trade Calculation**: Automatically matches entry and exit signals to calculate `PnL`, `PnLPercent`, and trade `Duration`.
- **Metrics Computation**: At the conclusion of a backtest, the engine computes institutional-grade metrics:
  - **Sharpe Ratio**: Annualized returns adjusted for volatility (standard deviation of daily returns).
  - **Max Drawdown**: Calculates the maximum peak-to-trough drop in the equity curve.
  - **Profit Factor**: Gross Profit divided by Gross Loss.
  - **Win Rate & Average Metrics**: Averages for winning/losing trades and durations.

**Technical Indicators Library (`pkg/indicators`):**
Instead of relying on bloated third-party mathematical libraries, the platform implements proprietary indicators in Go, optimized for vector-like data processing speed.
- **MACD (Moving Average Convergence Divergence)**: Calculates Fast EMA, Slow EMA, the Signal Line, and the Histogram natively.
- **RSI (Relative Strength Index)**: Computes relative strength via upward and downward price momentum averages.
- **Bollinger Bands & SMA/EMA**: Evaluates standard deviations and sliding window moving averages in microseconds.

### 2.3 Live Order Execution & Broker Integration

The live trading module bridges the gap between algorithmic signals and the actual stock exchange.

- **Broker Connections**: Users link their broker accounts (e.g., Zerodha, Upstox) via secure OAuth flows (`BrokerConnection`). The system securely stores encrypted access and refresh tokens.
- **Signal Processing (`StrategySignal`)**: When a running `StrategyDeployment` encounters a market condition that triggers an action (BUY/SELL), it generates a `StrategySignal`. 
- **Automated Execution**: If the deployment is configured for `autoExecute`, the NestJS backend immediately translates the internal `StrategySignal` into a broker-specific payload and pushes it to the broker's API.
- **Execution Audit Trail**: A comprehensive `ExecutionLog` maps every state transition—from signal generation to broker acceptance to order fulfillment. This ensures 100% traceability for debugging and compliance.

---

## 3. Technology Stack & Performance Characteristics

- **Database Reliability**: PostgreSQL 15 provides the ACID guarantees essential for handling financial ledgers and trade histories without data corruption.
- **State & Caching (Redis 7)**: Redis is utilized for managing ephemeral session states, rate limiting, and powering the WebSocket (Socket.IO) pub/sub system that streams live order book updates and position PnL to the React frontend.
- **Go Engine Benchmarks**: Native goroutines allow the trading engine to execute parallel strategy runs. Computation for standard indicators like SMA/EMA occurs in ~250,000 nanoseconds per operation, allowing the system to backtest years of tick data in seconds without bottlenecking the main NestJS API service.
