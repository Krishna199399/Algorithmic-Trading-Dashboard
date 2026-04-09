# 🚀 Start All Services - Complete Guide

## Prerequisites
- ✅ Docker Desktop running
- ✅ PostgreSQL & Redis containers running
- ✅ Go installed
- ✅ Node.js installed

## 📋 Quick Start - 3 Terminals

### Terminal 1: Golang Trading Engine (Port 50051)
```bash
cd backend-trading
.\trading-engine.exe
```

**Expected Output:**
```
INFO Starting AlgoTrading Engine {"env": "development"}
INFO Database connected
INFO Redis connected
INFO AlgoTrading Engine started successfully
INFO gRPC server starting {"port": "50051"}
```

---

### Terminal 2: Node.js Backend (Port 3001)
```bash
cd backend-saas
npm run start:dev
```

**Expected Output:**
```
[Nest] INFO [NestFactory] Starting Nest application...
[Nest] INFO [InstanceLoader] AppModule dependencies initialized
[Nest] INFO [RoutesResolver] Mapped {/api, GET} route
[Nest] INFO [NestApplication] Nest application successfully started
Application is running on: http://localhost:3001
```

---

### Terminal 3: React Frontend (Port 5173)
```bash
cd frontend
npm run dev
```

**Expected Output:**
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
➜  press h + enter to show help
```

---

## 🔧 Before Starting - Ensure Docker Services Running

**Check Docker containers:**
```bash
docker ps
```

**If containers are stopped, start them:**
```bash
docker start algotrading-postgres algotrading-redis
```

**Or start all services with docker-compose:**
```bash
docker-compose up -d
```

---

## 📊 Service Overview

| Service | Port | URL | Status Check |
|---------|------|-----|--------------|
| Frontend | 5173 | http://localhost:5173 | Open in browser |
| Node.js Backend | 3001 | http://localhost:3001/api | `curl http://localhost:3001/api` |
| Golang Engine | 50051 | grpc://localhost:50051 | `grpcurl -plaintext localhost:50051 trading.TradingService/HealthCheck` |
| PostgreSQL | 5432 | localhost:5432 | `docker ps` |
| Redis | 6379 | localhost:6379 | `docker ps` |

---

## 🎯 Full Startup Sequence (Copy-Paste Ready)

### Step 1: Start Docker Services
```bash
# Open Terminal 1
docker start algotrading-postgres algotrading-redis
docker ps
```

### Step 2: Start Golang Engine
```bash
# Keep Terminal 1 or open new Terminal
cd D:\algotradeing\backend-trading
.\trading-engine.exe
```

### Step 3: Start Node.js Backend
```bash
# Open Terminal 2
cd D:\algotradeing\backend-saas
npm run start:dev
```

### Step 4: Start React Frontend
```bash
# Open Terminal 3
cd D:\algotradeing\frontend
npm run dev
```

---

## 🧪 Verify All Services

### 1. Check Golang Engine
```bash
grpcurl -plaintext localhost:50051 trading.TradingService/HealthCheck
```
**Expected:** `{"status": "healthy", "version": "1.0.0"}`

### 2. Check Node.js Backend
```bash
curl http://localhost:3001/api
```
**Expected:** `{"message": "AlgoTrading API is running"}`

### 3. Check Frontend
Open browser: http://localhost:5173
**Expected:** Login page loads

### 4. Check Database
```bash
docker exec -it algotrading-postgres psql -U postgres -d algotrading -c "SELECT NOW();"
```

### 5. Check Redis
```bash
docker exec -it algotrading-redis redis-cli PING
```
**Expected:** `PONG`

---

## 🛑 Stop All Services

### Stop Frontend (Terminal 3)
Press `Ctrl + C`

### Stop Node.js Backend (Terminal 2)
Press `Ctrl + C`

### Stop Golang Engine (Terminal 1)
Press `Ctrl + C`

### Stop Docker Services (Optional)
```bash
docker stop algotrading-postgres algotrading-redis
```

---

## 🔄 Restart Individual Services

### Restart Golang Engine
```bash
cd backend-trading
.\trading-engine.exe
```

### Restart Node.js Backend
```bash
cd backend-saas
npm run start:dev
```

### Restart Frontend
```bash
cd frontend
npm run dev
```

---

## 🐛 Troubleshooting

### Issue: Port Already in Use

**Frontend (5173):**
```bash
# Find process using port
netstat -ano | findstr :5173
# Kill process
taskkill /PID <PID> /F
```

**Backend (3001):**
```bash
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

**Golang (50051):**
```bash
netstat -ano | findstr :50051
taskkill /PID <PID> /F
```

### Issue: Database Connection Failed
```bash
# Restart PostgreSQL
docker restart algotrading-postgres

# Check logs
docker logs algotrading-postgres
```

### Issue: Redis Connection Failed
```bash
# Restart Redis
docker restart algotrading-redis

# Check logs
docker logs algotrading-redis
```

### Issue: Module Not Found (Node.js)
```bash
cd backend-saas
npm install

cd ../frontend
npm install
```

---

## 📝 Development Workflow

### Daily Startup (Recommended Order)
1. Start Docker containers (if not running)
2. Start Golang engine (fastest startup)
3. Start Node.js backend (medium startup)
4. Start React frontend (instant startup)

### Why This Order?
- Docker services need to be ready first
- Golang engine connects to DB/Redis
- Node.js backend may call Golang engine
- Frontend calls Node.js backend

---

## 🎨 Terminal Layout Suggestion

```
┌─────────────────────────────────────────────────────────┐
│ Terminal 1: Golang Engine (backend-trading)            │
│ .\trading-engine.exe                                    │
│ Port: 50051                                             │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Terminal 2: Node.js Backend (backend-saas)              │
│ npm run start:dev                                       │
│ Port: 3001                                              │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Terminal 3: React Frontend (frontend)                   │
│ npm run dev                                             │
│ Port: 5173                                              │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Production Build Commands

### Build Golang Engine
```bash
cd backend-trading
go build -o trading-engine.exe cmd/server/main.go
```

### Build Node.js Backend
```bash
cd backend-saas
npm run build
npm run start:prod
```

### Build React Frontend
```bash
cd frontend
npm run build
# Serve with any static server
npx serve -s dist -p 5173
```

---

## 💡 Pro Tips

1. **Use Windows Terminal** with multiple tabs for better management
2. **Keep Docker Desktop running** in the background
3. **Check logs** if any service fails to start
4. **Use Ctrl+C** to gracefully stop services (don't close terminal)
5. **Restart in order** if you stop all services

---

## 🎯 Quick Test After Startup

```bash
# Test Golang Engine
grpcurl -plaintext localhost:50051 trading.TradingService/HealthCheck

# Test Node.js Backend
curl http://localhost:3001/api

# Test Frontend
# Open http://localhost:5173 in browser
```

---

## ✅ All Services Running Checklist

- [ ] Docker Desktop is running
- [ ] PostgreSQL container is running (port 5432)
- [ ] Redis container is running (port 6379)
- [ ] Golang engine is running (port 50051)
- [ ] Node.js backend is running (port 3001)
- [ ] React frontend is running (port 5173)
- [ ] Can access http://localhost:5173 in browser
- [ ] Can login to the application

**When all checked, you're ready to trade! 📈**
