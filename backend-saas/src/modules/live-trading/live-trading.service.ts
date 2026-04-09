import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MarketDataService } from '../market-data/market-data.service';
import { MarketDataGateway } from '../websocket/websocket.gateway';

export interface PlaceOrderDto {
  symbol: string;
  exchange?: string;
  side: 'buy' | 'sell';
  quantity: number;
  orderType: 'market' | 'limit' | 'sl' | 'sl-m';
  price?: number;
  triggerPrice?: number;
  product?: 'MIS' | 'CNC' | 'NRML';
  validity?: 'DAY' | 'IOC';
  portfolioId?: string;
}

@Injectable()
export class LiveTradingService {
  private readonly logger = new Logger(LiveTradingService.name);

  // In-memory simulation order store  (fills before DB write round-trip for speed)
  private simulationOrders: Map<string, any> = new Map();
  private simulationPositions: Map<string, any> = new Map(); // key = userId:symbol

  constructor(
    private prisma: PrismaService,
    private marketDataService: MarketDataService,
    private gateway: MarketDataGateway,
  ) { }

  // ─── UNIFIED ORDER PLACEMENT ─────────────────────────────────────────────────

  async placeOrder(userId: string, dto: PlaceOrderDto) {
    const {
      symbol,
      exchange = 'NSE',
      side,
      quantity,
      orderType,
      price,
      triggerPrice,
      product = 'MIS',
      validity = 'DAY',
    } = dto;

    // Get current market price (from mock or real provider)
    const marketPrice = await this.marketDataService.getCurrentPrice(symbol);
    const fillPrice = orderType === 'market' ? marketPrice : (price ?? marketPrice);

    const orderId = `SIM-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const order = {
      id: orderId,
      userId,
      symbol: symbol.toUpperCase(),
      exchange,
      side,
      quantity,
      orderType,
      price: fillPrice,
      triggerPrice,
      product,
      validity,
      status: orderType === 'market' ? 'FILLED' : 'PENDING',
      filledQty: orderType === 'market' ? quantity : 0,
      avgFillPrice: orderType === 'market' ? fillPrice : null,
      placedAt: new Date().toISOString(),
      filledAt: orderType === 'market' ? new Date().toISOString() : null,
      source: 'SIMULATION',
    };

    // Store in memory
    this.simulationOrders.set(orderId, order);

    // If market order: update position immediately
    if (orderType === 'market') {
      await this.updateSimulationPosition(userId, symbol.toUpperCase(), side, quantity, fillPrice);
      const positions = await this.getLivePositions(userId);
      this.gateway.broadcastPositionUpdate(userId, positions);
    }

    // Push order update over WebSocket
    this.gateway.broadcastOrderUpdate(userId, order);

    this.logger.log(`[SIM] Order ${orderId}: ${side.toUpperCase()} ${quantity} ${symbol} @ ₹${fillPrice} — ${order.status}`);

    return {
      success: true,
      orderId,
      status: order.status,
      fillPrice: order.orderType === 'market' ? fillPrice : null,
      message: order.status === 'FILLED'
        ? `Order filled at ₹${fillPrice.toFixed(2)}`
        : `Order placed — waiting for price ₹${fillPrice.toFixed(2)}`,
    };
  }

  // Cancel order
  async cancelSimOrder(userId: string, orderId: string) {
    const order = this.simulationOrders.get(orderId);
    if (!order || order.userId !== userId) {
      throw new BadRequestException('Order not found');
    }
    if (order.status === 'FILLED' || order.status === 'CANCELLED') {
      throw new BadRequestException(`Cannot cancel order in status: ${order.status}`);
    }
    order.status = 'CANCELLED';
    order.cancelledAt = new Date().toISOString();
    this.simulationOrders.set(orderId, order);
    this.gateway.broadcastOrderUpdate(userId, order);
    return { success: true, message: 'Order cancelled' };
  }

  // Get full order book for user
  async getOrderBook(userId: string) {
    const orders = Array.from(this.simulationOrders.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
    return orders;
  }

  // Margin calculator (simplified simulation)
  async getMarginRequired(userId: string, symbol: string, quantity: number, side: string, product = 'MIS') {
    const price = await this.marketDataService.getCurrentPrice(symbol);
    const tradeValue = price * quantity;

    // Simplified margin:
    // MIS = 20% margin (5x leverage)
    // CNC = 100% (full value)
    // NRML = 40% (2.5x leverage)
    const marginRatios: Record<string, number> = { MIS: 0.20, CNC: 1.0, NRML: 0.40 };
    const ratio = marginRatios[product] ?? 0.20;
    const marginRequired = tradeValue * ratio;
    const brokerage = Math.min(20, tradeValue * 0.0003); // flat ₹20 or 0.03%

    return {
      symbol: symbol.toUpperCase(),
      quantity,
      side,
      product,
      ltp: price,
      tradeValue: Math.round(tradeValue * 100) / 100,
      marginRequired: Math.round(marginRequired * 100) / 100,
      brokerage: Math.round(brokerage * 100) / 100,
      totalRequired: Math.round((marginRequired + brokerage) * 100) / 100,
    };
  }

  // ─── POSITION MANAGEMENT ─────────────────────────────────────────────────────

  private async updateSimulationPosition(
    userId: string,
    symbol: string,
    side: 'buy' | 'sell',
    quantity: number,
    price: number,
  ) {
    const key = `${userId}:${symbol}`;
    const existing = this.simulationPositions.get(key);

    if (side === 'buy') {
      if (existing) {
        const newQty = existing.quantity + quantity;
        const newAvg = (existing.avgPrice * existing.quantity + price * quantity) / newQty;
        this.simulationPositions.set(key, { ...existing, quantity: newQty, avgPrice: newAvg });
      } else {
        this.simulationPositions.set(key, {
          id: key,
          userId,
          symbol,
          side: 'long',
          quantity,
          avgPrice: price,
          openedAt: new Date().toISOString(),
          product: 'MIS',
        });
      }
    } else if (side === 'sell' && existing) {
      const newQty = existing.quantity - quantity;
      if (newQty <= 0) {
        this.simulationPositions.delete(key);
      } else {
        this.simulationPositions.set(key, { ...existing, quantity: newQty });
      }
    }
  }

  // Get live positions enriched with current LTP and P&L
  async getLivePositions(userId: string) {
    const positions = Array.from(this.simulationPositions.values())
      .filter(p => p.userId === userId);

    const enriched = await Promise.all(
      positions.map(async (p) => {
        try {
          const ltp = await this.marketDataService.getCurrentPrice(p.symbol);
          const invested = p.avgPrice * p.quantity;
          const currentValue = ltp * p.quantity;
          const pnl = currentValue - invested;
          const pnlPct = invested > 0 ? (pnl / invested) * 100 : 0;

          return {
            ...p,
            ltp,
            invested: Math.round(invested * 100) / 100,
            currentValue: Math.round(currentValue * 100) / 100,
            pnl: Math.round(pnl * 100) / 100,
            pnlPct: Math.round(pnlPct * 100) / 100,
            dayPnl: Math.round(pnl * 100) / 100,
          };
        } catch {
          return {
            ...p,
            ltp: p.avgPrice,
            invested: p.avgPrice * p.quantity,
            currentValue: p.avgPrice * p.quantity,
            pnl: 0,
            pnlPct: 0,
            dayPnl: 0,
          };
        }
      }),
    );

    return enriched;
  }

  // Close a position immediately at market
  async closePosition(userId: string, positionId: string) {
    const key = positionId; // id = userId:symbol
    const position = this.simulationPositions.get(key);

    if (!position || position.userId !== userId) {
      throw new BadRequestException('Position not found');
    }

    return this.placeOrder(userId, {
      symbol: position.symbol,
      side: 'sell',
      quantity: position.quantity,
      orderType: 'market',
      product: position.product || 'MIS',
    });
  }

  // ─── WATCHLIST ──────────────────────────────────────────────────────────────

  async getWatchlist(userId: string) {
    const defaultSymbols = ['NIFTY', 'RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'WIPRO'];

    const watchlist = await Promise.all(
      defaultSymbols.map(async (symbol) => {
        try {
          const price = await this.marketDataService.getCurrentPrice(symbol);
          const change = (Math.random() - 0.5) * price * 0.02;
          return {
            symbol,
            ltp: Math.round(price * 100) / 100,
            change: Math.round(change * 100) / 100,
            changePercent: Math.round((change / price) * 10000) / 100,
            high: Math.round((price * 1.01) * 100) / 100,
            low: Math.round((price * 0.99) * 100) / 100,
            volume: Math.floor(Math.random() * 5000000) + 100000,
          };
        } catch {
          return null;
        }
      }),
    );

    return watchlist.filter(Boolean);
  }

  // ─── LEGACY PAPER TRADING (kept for backwards compat) ───────────────────────

  async placeQuickOrder(userId: string, data: any) {
    return this.placeOrder(userId, {
      symbol: data.symbol,
      side: data.side,
      quantity: data.quantity,
      orderType: data.orderType || 'market',
      price: data.price,
      product: data.product || 'MIS',
      portfolioId: data.portfolioId,
    });
  }

  async getActiveOrders(userId: string, _portfolioId?: string) {
    const all = await this.getOrderBook(userId);
    return all.filter(o => o.status === 'PENDING' || o.status === 'PARTIAL');
  }

  async cancelOrder(userId: string, orderId: string) {
    return this.cancelSimOrder(userId, orderId);
  }

  async getRiskMetrics(userId: string, _portfolioId: string) {
    const positions = await this.getLivePositions(userId);
    const totalInvested = positions.reduce((s, p) => s + p.invested, 0);
    const totalCurrent = positions.reduce((s, p) => s + p.currentValue, 0);
    const totalPnl = totalCurrent - totalInvested;

    return {
      portfolioValue: Math.round(totalCurrent * 100) / 100,
      investedValue: Math.round(totalInvested * 100) / 100,
      currentValue: Math.round(totalCurrent * 100) / 100,
      availableBalance: 100000,
      totalPnl: Math.round(totalPnl * 100) / 100,
      totalPnlPercentage: totalInvested > 0 ? Math.round((totalPnl / totalInvested) * 10000) / 100 : 0,
      riskScore: Math.min(100, positions.length * 15),
      positionCount: positions.length,
      topPositions: positions.slice(0, 5),
    };
  }

  calculatePositionSize(data: {
    portfolioValue: number;
    riskPercentage: number;
    entryPrice: number;
    stopLoss: number;
  }) {
    const { portfolioValue, riskPercentage, entryPrice, stopLoss } = data;
    const riskAmount = portfolioValue * (riskPercentage / 100);
    const riskPerShare = Math.abs(entryPrice - stopLoss);
    if (riskPerShare === 0) throw new BadRequestException('Stop loss cannot equal entry price');
    const quantity = Math.floor(riskAmount / riskPerShare);
    return {
      quantity,
      totalCost: quantity * entryPrice,
      riskAmount,
      riskPerShare,
    };
  }
}
