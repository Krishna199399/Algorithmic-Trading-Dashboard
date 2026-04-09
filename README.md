# AlgoTrading SaaS Platform

A professional algorithmic trading platform built with React, NestJS, PostgreSQL, and Redis. Designed for Indian traders with full support for Indian Rupees (₹) and local market conventions.

## 🚀 Quick Start

### Prerequisites
- Node.js v20+
- PostgreSQL 15+
- Redis 7+
- Docker (optional)

### Installation

```bash
# 1. Install dependencies
cd backend-saas && npm install
cd ../frontend && npm install

# 2. Start database services
docker-compose up -d postgres redis

# 3. Run database migrations
cd backend-saas
npm run prisma:migrate

# 4. Start development servers
# Terminal 1 - Backend
cd backend-saas
npm run start:dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Access
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Database GUI**: `npx prisma studio` (in backend-saas folder)

## ✅ Current Features

### Core Functionality
- ✅ User Authentication (JWT with refresh tokens)
- ✅ Strategy Management (Create, Edit, Delete, Deploy)
- ✅ Backtesting Engine (Test strategies on historical data)
- ✅ Paper Trading (Simulate trades without real money)
- ✅ Portfolio Management (Multiple portfolios support)
- ✅ Trade History & Analytics
- ✅ Settings & Preferences
- ✅ Dark Mode Support
- ✅ Responsive Design (Mobile, Tablet, Desktop)
- ✅ Indian Rupee Support (₹ with Lakhs/Crores formatting)

### Technical Features
- ✅ RESTful API with NestJS
- ✅ PostgreSQL with Prisma ORM
- ✅ Redis Caching
- ✅ JWT Authentication
- ✅ Role-based Access Control
- ✅ Input Validation & Sanitization
- ✅ Comprehensive Error Handling
- ✅ TypeScript Throughout

## 🛠️ Tech Stack

### Frontend
- React 18 + TypeScript
- Vite (Build Tool)
- Tailwind CSS (Styling)
- Zustand (State Management)
- React Router (Navigation)
- Axios (HTTP Client)
- Lucide Icons

### Backend
- NestJS + TypeScript
- Prisma ORM
- PostgreSQL (Database)
- Redis (Caching)
- JWT (Authentication)
- Bcrypt (Password Hashing)
- Class Validator (Input Validation)

## 📁 Project Structure

```
algotrading/
├── backend-saas/              # NestJS backend service
│   ├── src/
│   │   ├── modules/           # Feature modules
│   │   │   ├── auth/          # Authentication
│   │   │   ├── strategies/    # Strategy management
│   │   │   ├── backtesting/   # Backtesting engine
│   │   │   ├── orders/        # Order management
│   │   │   ├── portfolios/    # Portfolio management
│   │   │   ├── positions/     # Position tracking
│   │   │   ├── trades/        # Trade history
│   │   │   └── users/         # User management
│   │   ├── database/          # Prisma configuration
│   │   └── main.ts            # Application entry
│   └── prisma/
│       └── schema.prisma      # Database schema
├── frontend/                  # React frontend
│   ├── src/
│   │   ├── features/          # Feature-based components
│   │   │   ├── auth/          # Login, Register
│   │   │   ├── dashboard/     # Dashboard
│   │   │   ├── strategies/    # Strategy pages
│   │   │   ├── backtesting/   # Backtesting UI
│   │   │   ├── paper-trading/ # Paper trading
│   │   │   ├── portfolio/     # Portfolio pages
│   │   │   ├── trades/        # Trade history
│   │   │   └── settings/      # Settings
│   │   ├── api/               # API clients
│   │   ├── store/             # Zustand stores
│   │   ├── components/        # Shared components
│   │   └── utils/             # Utility functions
│   └── public/                # Static assets
└── docker-compose.yml         # Docker services
```

## 📚 Documentation

- **[API_CONTRACTS.md](./API_CONTRACTS.md)** - API endpoints and request/response schemas
- **[DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)** - Complete database structure
- **[SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md)** - System architecture overview
- **[DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)** - Future features and roadmap
- **[DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)** - Production deployment guide
- **[TESTING_COMPLETE.md](./TESTING_COMPLETE.md)** - Testing status and results
- **[BUG_TRACKER.md](./BUG_TRACKER.md)** - Bug tracking template

## 🧪 Testing

### Current Status
All core features have been tested and are working:
- ✅ Authentication flow
- ✅ Strategy CRUD operations
- ✅ Backtesting functionality
- ✅ Paper trading simulation
- ✅ Portfolio management
- ✅ Trade history display
- ✅ Dark mode toggle
- ✅ Responsive design

See [TESTING_COMPLETE.md](./TESTING_COMPLETE.md) for detailed test results.

### Run Tests
```bash
# Backend tests
cd backend-saas
npm test

# Frontend tests
cd frontend
npm test
```

## 📦 Deployment

### Production Build
```bash
# Build backend
cd backend-saas
npm run build
npm run start:prod

# Build frontend
cd frontend
npm run build
# Serve dist/ folder with nginx or similar
```

### Docker Deployment
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

See [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) for complete deployment guide.

## 🔐 Security Features

- JWT token authentication with refresh tokens
- Password hashing with bcrypt (10 rounds)
- Input validation and sanitization
- CORS configuration
- Rate limiting (planned)
- SQL injection prevention (Prisma ORM)
- XSS protection
- Secure HTTP headers

## 🎯 Next Development Phase

### Planned Features
1. **Real-time Market Data**
   - Live price feeds
   - WebSocket integration
   - Market depth data

2. **Advanced Charting**
   - TradingView integration
   - Technical indicators
   - Drawing tools

3. **Live Trading**
   - Broker integration (Zerodha, Upstox)
   - Real order execution
   - Risk management

4. **Notifications**
   - Email alerts
   - SMS notifications
   - Push notifications

5. **Mobile App**
   - React Native app
   - iOS and Android support
   - Push notifications

6. **Strategy Marketplace**
   - Share strategies
   - Buy/sell strategies
   - Community ratings

See [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md) for detailed roadmap.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

Proprietary - All rights reserved

## 👥 Team

Built with ❤️ for Indian algorithmic traders

## 📞 Support

For support:
- Email: support@algotrading.com
- Documentation: See docs/ folder
- Issues: Open a GitHub issue

## ⚠️ Disclaimer

This platform is for educational and informational purposes. Trading involves risk. Past performance does not guarantee future results. Users should conduct their own research and consult with financial advisors before making investment decisions.

---

**Status**: Production Ready for Beta Testing  
**Version**: 1.0.0  
**Last Updated**: February 17, 2026  
**Platform Completion**: 98%
