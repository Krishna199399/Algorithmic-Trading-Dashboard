# API Contracts - AlgoTrading SaaS

## Base URLs

```
Development:  http://localhost:3000/api
Staging:      https://staging-api.algotrading.com/api
Production:   https://api.algotrading.com/api
```

## Authentication

All authenticated endpoints require JWT token in header:
```
Authorization: Bearer <access_token>
```

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Error Codes

```
400 - BAD_REQUEST
401 - UNAUTHORIZED
403 - FORBIDDEN
404 - NOT_FOUND
409 - CONFLICT
422 - VALIDATION_ERROR
429 - RATE_LIMIT_EXCEEDED
500 - INTERNAL_SERVER_ERROR
503 - SERVICE_UNAVAILABLE
```

---

## 1. Authentication APIs

### POST /auth/register
Register a new user

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "country": "US"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe"
    },
    "accessToken": "jwt_token",
    "refreshToken": "refresh_token"
  }
}
```

### POST /auth/login
User login

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "roles": ["user"]
    },
    "accessToken": "jwt_token",
    "refreshToken": "refresh_token",
    "expiresIn": 3600
  }
}
```

### POST /auth/refresh
Refresh access token

**Request:**
```json
{
  "refreshToken": "refresh_token"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "accessToken": "new_jwt_token",
    "expiresIn": 3600
  }
}
```

### POST /auth/logout
Logout user

**Response:** `200 OK`

### POST /auth/forgot-password
Request password reset

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response:** `200 OK`

### POST /auth/reset-password
Reset password with token

**Request:**
```json
{
  "token": "reset_token",
  "newPassword": "NewSecurePass123!"
}
```

**Response:** `200 OK`

---

## 2. User APIs

### GET /users/me
Get current user profile

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "profile": {
      "firstName": "John",
      "lastName": "Doe",
      "phone": "+1234567890",
      "country": "US",
      "timezone": "America/New_York",
      "avatarUrl": "https://..."
    },
    "subscription": {
      "plan": "Pro",
      "status": "active",
      "currentPeriodEnd": "2024-02-15T00:00:00Z"
    },
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### PATCH /users/me
Update user profile

**Request:**
```json
{
  "firstName": "John",
  "lastName": "Smith",
  "phone": "+1234567890",
  "timezone": "America/New_York"
}
```

**Response:** `200 OK`

### POST /users/me/avatar
Upload avatar

**Request:** `multipart/form-data`
- file: image file

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "avatarUrl": "https://cdn.algotrading.com/avatars/uuid.jpg"
  }
}
```

---

## 3. Subscription APIs

### GET /subscriptions/plans
Get all subscription plans

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Free",
      "priceMonthly": 0,
      "priceYearly": 0,
      "features": {
        "maxStrategies": 2,
        "backtesting": true,
        "paperTrading": true,
        "liveTrading": false,
        "apiCallsPerDay": 1000
      }
    },
    {
      "id": "uuid",
      "name": "Pro",
      "priceMonthly": 49.99,
      "priceYearly": 499.99,
      "features": {
        "maxStrategies": 10,
        "backtesting": true,
        "paperTrading": true,
        "liveTrading": true,
        "apiCallsPerDay": 10000
      }
    }
  ]
}
```

### POST /subscriptions/subscribe
Subscribe to a plan

**Request:**
```json
{
  "planId": "uuid",
  "billingCycle": "monthly",
  "paymentMethodId": "pm_xxx"
}
```

**Response:** `201 Created`

### POST /subscriptions/cancel
Cancel subscription

**Response:** `200 OK`

### GET /subscriptions/invoices
Get user invoices

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "invoiceNumber": "INV-2024-001",
      "amount": 49.99,
      "status": "paid",
      "paidAt": "2024-01-15T00:00:00Z",
      "pdfUrl": "https://..."
    }
  ]
}
```

---

## 4. Strategy APIs

### GET /strategies
Get user strategies

**Query Parameters:**
- status: draft | active | paused | archived
- page: number (default: 1)
- limit: number (default: 20)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "strategies": [
      {
        "id": "uuid",
        "name": "Moving Average Crossover",
        "description": "Simple MA crossover strategy",
        "type": "rule_based",
        "status": "active",
        "symbols": ["AAPL", "GOOGL"],
        "timeframe": "1h",
        "performance": {
          "totalTrades": 45,
          "winRate": 62.5,
          "totalPnl": 1250.50
        },
        "createdAt": "2024-01-01T00:00:00Z",
        "deployedAt": "2024-01-05T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

### POST /strategies
Create new strategy

**Request:**
```json
{
  "name": "My Strategy",
  "description": "Strategy description",
  "type": "rule_based",
  "symbols": ["AAPL", "GOOGL"],
  "timeframe": "1h",
  "config": {
    "entryRules": [
      {
        "indicator": "SMA",
        "period": 20,
        "condition": "crosses_above",
        "value": "SMA_50"
      }
    ],
    "exitRules": [
      {
        "type": "stop_loss",
        "value": 0.02
      }
    ]
  },
  "riskParameters": {
    "maxPositionSize": 1000,
    "stopLoss": 0.02,
    "takeProfit": 0.05
  }
}
```

**Response:** `201 Created`

### GET /strategies/:id
Get strategy details

**Response:** `200 OK`

### PATCH /strategies/:id
Update strategy

**Request:**
```json
{
  "name": "Updated Strategy Name",
  "config": { ... }
}
```

**Response:** `200 OK`

### DELETE /strategies/:id
Delete strategy

**Response:** `204 No Content`

### POST /strategies/:id/deploy
Deploy strategy to live/paper trading

**Request:**
```json
{
  "portfolioId": "uuid",
  "mode": "paper" // or "live"
}
```

**Response:** `200 OK`

### POST /strategies/:id/pause
Pause active strategy

**Response:** `200 OK`

### POST /strategies/:id/resume
Resume paused strategy

**Response:** `200 OK`

---

## 5. Backtesting APIs

### POST /backtests
Create and run backtest

**Request:**
```json
{
  "strategyId": "uuid",
  "name": "Backtest 2023",
  "startDate": "2023-01-01",
  "endDate": "2023-12-31",
  "initialCapital": 10000,
  "symbols": ["AAPL", "GOOGL"],
  "config": {
    "commission": 0.001,
    "slippage": 0.0005
  }
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "backtestId": "uuid",
    "status": "pending"
  }
}
```

### GET /backtests/:id
Get backtest status and results

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "completed",
    "progress": 100,
    "results": {
      "totalTrades": 150,
      "winningTrades": 95,
      "losingTrades": 55,
      "winRate": 63.33,
      "totalPnl": 2450.75,
      "totalReturn": 24.51,
      "sharpeRatio": 1.85,
      "maxDrawdown": -8.5,
      "profitFactor": 2.15,
      "avgWin": 45.20,
      "avgLoss": -28.30,
      "equityCurve": [
        {"date": "2023-01-01", "equity": 10000},
        {"date": "2023-01-02", "equity": 10050}
      ]
    },
    "completedAt": "2024-01-15T10:30:00Z"
  }
}
```

### GET /backtests
Get user backtests

**Response:** `200 OK`

### DELETE /backtests/:id
Delete backtest

**Response:** `204 No Content`

---

## 6. Portfolio APIs

### GET /portfolios
Get user portfolios

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Paper Trading Account",
      "type": "paper",
      "broker": "alpaca",
      "initialCapital": 10000,
      "currentCapital": 11250.50,
      "totalPnl": 1250.50,
      "totalPnlPercent": 12.51,
      "status": "active",
      "positions": 3,
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### POST /portfolios
Create new portfolio

**Request:**
```json
{
  "name": "My Live Account",
  "type": "live",
  "broker": "alpaca",
  "brokerAccountId": "account_id",
  "initialCapital": 10000
}
```

**Response:** `201 Created`

### GET /portfolios/:id
Get portfolio details

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Paper Trading Account",
    "type": "paper",
    "currentCapital": 11250.50,
    "totalPnl": 1250.50,
    "positions": [
      {
        "id": "uuid",
        "symbol": "AAPL",
        "side": "long",
        "quantity": 10,
        "avgEntryPrice": 150.00,
        "currentPrice": 155.50,
        "unrealizedPnl": 55.00,
        "unrealizedPnlPercent": 3.67,
        "openedAt": "2024-01-10T09:30:00Z"
      }
    ],
    "performance": {
      "today": {
        "pnl": 125.50,
        "pnlPercent": 1.12
      },
      "week": {
        "pnl": 450.00,
        "pnlPercent": 4.11
      },
      "month": {
        "pnl": 1250.50,
        "pnlPercent": 12.51
      }
    }
  }
}
```

---

## 7. Order APIs

### POST /orders
Place new order

**Request:**
```json
{
  "portfolioId": "uuid",
  "strategyId": "uuid",
  "symbol": "AAPL",
  "side": "buy",
  "type": "limit",
  "quantity": 10,
  "limitPrice": 150.00,
  "timeInForce": "day"
}
```

**Response:** `201 Created`

### GET /orders
Get user orders

**Query Parameters:**
- portfolioId: uuid
- status: pending | filled | cancelled
- startDate: ISO date
- endDate: ISO date
- page: number
- limit: number

**Response:** `200 OK`

### GET /orders/:id
Get order details

**Response:** `200 OK`

### DELETE /orders/:id
Cancel order

**Response:** `200 OK`

---

## 8. Trade APIs

### GET /trades
Get trade history

**Query Parameters:**
- portfolioId: uuid
- strategyId: uuid
- symbol: string
- startDate: ISO date
- endDate: ISO date
- page: number
- limit: number

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "trades": [
      {
        "id": "uuid",
        "symbol": "AAPL",
        "side": "buy",
        "quantity": 10,
        "price": 150.00,
        "commission": 1.00,
        "pnl": null,
        "executedAt": "2024-01-10T09:30:00Z"
      }
    ],
    "pagination": { ... }
  }
}
```

### GET /trades/analytics
Get trade analytics

**Query Parameters:**
- portfolioId: uuid
- startDate: ISO date
- endDate: ISO date

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "totalTrades": 150,
    "winningTrades": 95,
    "losingTrades": 55,
    "winRate": 63.33,
    "totalPnl": 2450.75,
    "avgWin": 45.20,
    "avgLoss": -28.30,
    "largestWin": 250.00,
    "largestLoss": -150.00,
    "profitFactor": 2.15,
    "bySymbol": [
      {
        "symbol": "AAPL",
        "trades": 50,
        "pnl": 850.50,
        "winRate": 68.0
      }
    ]
  }
}
```

---

## 9. Market Data APIs

### GET /market/quote/:symbol
Get real-time quote

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "price": 155.50,
    "change": 2.50,
    "changePercent": 1.63,
    "volume": 50000000,
    "high": 156.00,
    "low": 153.00,
    "open": 154.00,
    "previousClose": 153.00,
    "timestamp": "2024-01-15T15:59:00Z"
  }
}
```

### GET /market/history/:symbol
Get historical data

**Query Parameters:**
- timeframe: 1m | 5m | 15m | 1h | 1d
- startDate: ISO date
- endDate: ISO date

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "symbol": "AAPL",
    "timeframe": "1h",
    "bars": [
      {
        "timestamp": "2024-01-15T09:00:00Z",
        "open": 154.00,
        "high": 155.00,
        "low": 153.50,
        "close": 154.50,
        "volume": 1000000
      }
    ]
  }
}
```

---

## 10. Alert APIs

### GET /alerts
Get user alerts

**Response:** `200 OK`

### POST /alerts
Create new alert

**Request:**
```json
{
  "type": "price",
  "condition": {
    "type": "price_above",
    "symbol": "AAPL",
    "value": 160.00
  },
  "channels": ["email", "push"],
  "message": "AAPL crossed $160"
}
```

**Response:** `201 Created`

### PATCH /alerts/:id
Update alert

**Response:** `200 OK`

### DELETE /alerts/:id
Delete alert

**Response:** `204 No Content`

---

## 11. Notification APIs

### GET /notifications
Get user notifications

**Query Parameters:**
- isRead: boolean
- page: number
- limit: number

**Response:** `200 OK`

### PATCH /notifications/:id/read
Mark notification as read

**Response:** `200 OK`

### POST /notifications/read-all
Mark all notifications as read

**Response:** `200 OK`

---

## 12. Admin APIs

### GET /admin/users
Get all users (admin only)

**Response:** `200 OK`

### PATCH /admin/users/:id/status
Update user status

**Request:**
```json
{
  "status": "suspended"
}
```

**Response:** `200 OK`

### GET /admin/analytics
Get platform analytics

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 1500,
      "active": 1200,
      "new": 50
    },
    "strategies": {
      "total": 3000,
      "active": 800
    },
    "trades": {
      "today": 5000,
      "volume": 2500000
    },
    "revenue": {
      "mrr": 25000,
      "arr": 300000
    }
  }
}
```

---

## WebSocket Events

### Connection
```javascript
const socket = io('wss://api.algotrading.com', {
  auth: {
    token: 'jwt_token'
  }
});
```

### Subscribe to Market Data
```javascript
socket.emit('subscribe:market', {
  symbols: ['AAPL', 'GOOGL']
});

socket.on('market:price', (data) => {
  // { symbol: 'AAPL', price: 155.50, ... }
});
```

### Subscribe to Portfolio Updates
```javascript
socket.emit('subscribe:portfolio', {
  portfolioId: 'uuid'
});

socket.on('portfolio:update', (data) => {
  // { portfolioId, currentCapital, totalPnl, ... }
});
```

### Subscribe to Trade Updates
```javascript
socket.emit('subscribe:trades', {
  portfolioId: 'uuid'
});

socket.on('trade:executed', (data) => {
  // { tradeId, symbol, side, quantity, price, ... }
});
```

### Subscribe to Strategy Status
```javascript
socket.emit('subscribe:strategy', {
  strategyId: 'uuid'
});

socket.on('strategy:status', (data) => {
  // { strategyId, status, lastExecution, ... }
});
```

---

## Rate Limits

```
Tier          | Requests/Minute | Requests/Day
─────────────────────────────────────────────────
Free          | 60              | 1,000
Basic         | 120             | 5,000
Pro           | 300             | 20,000
Enterprise    | 1,000           | 100,000
```

## Pagination

All list endpoints support pagination:
```
?page=1&limit=20
```

Response includes pagination metadata:
```json
{
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```
