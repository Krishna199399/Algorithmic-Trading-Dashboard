import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/market-data',
})
export class MarketDataGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MarketDataGateway.name);
  private subscriptions: Map<string, Set<string>> = new Map(); // socketId -> symbols

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) { }

  async handleConnection(client: Socket) {
    try {
      // Verify JWT token
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Client ${client.id} connection rejected: No token`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      client.data.userId = payload.sub;

      this.logger.log(`Client connected: ${client.id} (User: ${payload.sub})`);

      // Send connection success
      client.emit('connected', { message: 'Connected to market data stream' });
    } catch (error) {
      this.logger.error(`Client ${client.id} authentication failed:`, error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.subscriptions.delete(client.id);
  }

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { symbols: string[] },
  ) {
    const { symbols } = data;

    if (!symbols || !Array.isArray(symbols)) {
      client.emit('error', { message: 'Invalid symbols format' });
      return;
    }

    // Store subscriptions for this client
    this.subscriptions.set(client.id, new Set(symbols));

    this.logger.log(`Client ${client.id} subscribed to: ${symbols.join(', ')}`);

    client.emit('subscribed', { symbols, message: 'Subscribed successfully' });
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { symbols: string[] },
  ) {
    const { symbols } = data;
    const clientSubs = this.subscriptions.get(client.id);

    if (clientSubs) {
      symbols.forEach(symbol => clientSubs.delete(symbol));
      this.logger.log(`Client ${client.id} unsubscribed from: ${symbols.join(', ')}`);
    }

    client.emit('unsubscribed', { symbols });
  }

  // Push a real market data tick to subscribed clients (called by MarketDataService)
  pushTick(symbol: string, tick: {
    price: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    change: number;
    changePercent: number;
    timestamp: string;
  }) {
    if (this.subscriptions.size === 0) return;

    this.subscriptions.forEach((symbols, socketId) => {
      if (!symbols.has(symbol.toUpperCase())) return;
      const clients = Array.from(this.server.sockets.sockets.values());
      const client = clients.find(c => c.id === socketId);
      if (client) {
        client.emit('price-update', [{ symbol, ...tick }]);
      }
    });
  }

  // Broadcast order updates
  broadcastOrderUpdate(userId: string, order: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('order-update', order);
      }
    });
  }

  // Broadcast position updates
  broadcastPositionUpdate(userId: string, position: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('position-update', position);
      }
    });
  }

  // Broadcast trade updates
  broadcastTradeUpdate(userId: string, trade: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('trade-update', trade);
      }
    });
  }

  // Broadcast deployment updates
  broadcastDeploymentUpdate(userId: string, deployment: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('deployment-update', deployment);
      }
    });
  }

  // Broadcast signal updates
  broadcastSignalUpdate(userId: string, signal: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('signal-update', signal);
      }
    });
  }

  // Broadcast alert updates
  broadcastAlert(userId: string, alert: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('alert', alert);
      }
    });
  }

  // Broadcast notification
  broadcastNotification(userId: string, notification: any) {
    this.server.sockets.sockets.forEach(client => {
      if (client.data.userId === userId) {
        client.emit('notification', notification);
      }
    });
  }

  // Broadcast market data
  broadcastMarketData(symbol: string, data: any) {
    this.server.emit('market-data', { symbol, data });
  }


  onModuleDestroy() {
    // No polling intervals to clean up — market data is pushed via MarketDataService
  }
}

