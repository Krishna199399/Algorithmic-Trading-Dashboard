import { Injectable, Logger, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';

@Injectable()
export class BrokerService {
  private readonly logger = new Logger(BrokerService.name);
  private readonly kiteApiKey: string;
  private readonly kiteApiSecret: string;
  private readonly kiteBaseUrl = 'https://api.kite.trade';

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.kiteApiKey = this.configService.get('ZERODHA_API_KEY');
    this.kiteApiSecret = this.configService.get('ZERODHA_API_SECRET');
    
    // Log configuration status (without exposing secrets)
    if (!this.kiteApiKey || !this.kiteApiSecret) {
      this.logger.warn('Zerodha API credentials not configured. Please add ZERODHA_API_KEY and ZERODHA_API_SECRET to .env file');
    } else {
      this.logger.log('Zerodha API credentials loaded successfully');
    }
  }

  // Generate Zerodha Login URL
  generateLoginUrl(userId: string): string {
    if (!this.kiteApiKey || !this.kiteApiSecret) {
      throw new BadRequestException('Zerodha API credentials not configured. Please add ZERODHA_API_KEY and ZERODHA_API_SECRET to backend .env file');
    }
    
    const redirectUrl = this.configService.get('ZERODHA_REDIRECT_URL') || 'http://localhost:5173/broker/callback';
    const state = Buffer.from(JSON.stringify({ userId, timestamp: Date.now() })).toString('base64');
    
    return `https://kite.zerodha.com/connect/login?api_key=${this.kiteApiKey}&state=${state}`;
  }

  // Handle OAuth Callback and Generate Access Token
  async handleCallback(requestToken: string, userId: string): Promise<any> {
    try {
      // Generate checksum
      const checksum = crypto
        .createHash('sha256')
        .update(this.kiteApiKey + requestToken + this.kiteApiSecret)
        .digest('hex');

      // Exchange request token for access token
      const response = await axios.post(`${this.kiteBaseUrl}/session/token`, {
        api_key: this.kiteApiKey,
        request_token: requestToken,
        checksum: checksum,
      });

      const { access_token, refresh_token, login_time } = response.data.data;

      // Store broker connection in database
      const brokerConnection = await this.prisma.brokerConnection.upsert({
        where: { userId },
        create: {
          userId,
          broker: 'zerodha',
          accessToken: access_token,
          refreshToken: refresh_token,
          tokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          status: 'active',
        },
        update: {
          accessToken: access_token,
          refreshToken: refresh_token,
          tokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
          status: 'active',
          lastSyncAt: new Date(),
        },
      });

      this.logger.log(`Broker connected for user: ${userId}`);
      return brokerConnection;
    } catch (error) {
      this.logger.error('Failed to connect broker:', error);
      throw new BadRequestException('Failed to connect to Zerodha');
    }
  }

  // Get Access Token for User
  private async getAccessToken(userId: string): Promise<string> {
    const connection = await this.prisma.brokerConnection.findUnique({
      where: { userId },
    });

    if (!connection || connection.status !== 'active') {
      throw new UnauthorizedException('Broker not connected. Please connect your Zerodha account.');
    }

    // Check if token is expired
    if (new Date() > connection.tokenExpiry) {
      throw new UnauthorizedException('Broker session expired. Please reconnect your Zerodha account.');
    }

    return connection.accessToken;
  }

  // Place Order
  async placeOrder(userId: string, orderData: {
    tradingsymbol: string;
    exchange: string;
    transaction_type: 'BUY' | 'SELL';
    quantity: number;
    order_type: 'MARKET' | 'LIMIT' | 'SL' | 'SL-M';
    product: 'CNC' | 'MIS' | 'NRML';
    price?: number;
    trigger_price?: number;
    validity?: 'DAY' | 'IOC';
    disclosed_quantity?: number;
    tag?: string;
  }) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.post(
        `${this.kiteBaseUrl}/orders/regular`,
        {
          api_key: this.kiteApiKey,
          ...orderData,
          validity: orderData.validity || 'DAY',
        },
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
        }
      );

      const orderId = response.data.data.order_id;

      // Store order in database
      await this.prisma.brokerOrder.create({
        data: {
          userId,
          brokerOrderId: orderId,
          broker: 'zerodha',
          symbol: orderData.tradingsymbol,
          exchange: orderData.exchange,
          side: orderData.transaction_type,
          orderType: orderData.order_type,
          quantity: orderData.quantity,
          price: orderData.price,
          triggerPrice: orderData.trigger_price,
          product: orderData.product,
          status: 'PENDING',
        },
      });

      this.logger.log(`Order placed: ${orderId} for user: ${userId}`);
      return { orderId, status: 'success' };
    } catch (error) {
      this.logger.error('Failed to place order:', error.response?.data || error);
      throw new BadRequestException(error.response?.data?.message || 'Failed to place order');
    }
  }

  // Modify Order
  async modifyOrder(userId: string, orderId: string, modifications: {
    quantity?: number;
    price?: number;
    order_type?: string;
    trigger_price?: number;
    validity?: string;
  }) {
    const accessToken = await this.getAccessToken(userId);

    try {
      await axios.put(
        `${this.kiteBaseUrl}/orders/regular/${orderId}`,
        {
          api_key: this.kiteApiKey,
          ...modifications,
        },
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
        }
      );

      // Update in database
      await this.prisma.brokerOrder.updateMany({
        where: { userId, brokerOrderId: orderId },
        data: {
          quantity: modifications.quantity,
          price: modifications.price,
          triggerPrice: modifications.trigger_price,
        },
      });

      return { success: true, message: 'Order modified successfully' };
    } catch (error) {
      this.logger.error('Failed to modify order:', error.response?.data || error);
      throw new BadRequestException('Failed to modify order');
    }
  }

  // Cancel Order
  async cancelOrder(userId: string, orderId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      await axios.delete(
        `${this.kiteBaseUrl}/orders/regular/${orderId}`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      // Update in database
      await this.prisma.brokerOrder.updateMany({
        where: { userId, brokerOrderId: orderId },
        data: { status: 'CANCELLED' },
      });

      return { success: true, message: 'Order cancelled successfully' };
    } catch (error) {
      this.logger.error('Failed to cancel order:', error.response?.data || error);
      throw new BadRequestException('Failed to cancel order');
    }
  }

  // Get Orders
  async getOrders(userId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.get(
        `${this.kiteBaseUrl}/orders`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      this.logger.error('Failed to fetch orders:', error.response?.data || error);
      throw new BadRequestException('Failed to fetch orders');
    }
  }

  // Get Positions
  async getPositions(userId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.get(
        `${this.kiteBaseUrl}/portfolio/positions`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      this.logger.error('Failed to fetch positions:', error.response?.data || error);
      throw new BadRequestException('Failed to fetch positions');
    }
  }

  // Get Holdings
  async getHoldings(userId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.get(
        `${this.kiteBaseUrl}/portfolio/holdings`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      this.logger.error('Failed to fetch holdings:', error.response?.data || error);
      throw new BadRequestException('Failed to fetch holdings');
    }
  }

  // Get Account Balance/Margins
  async getMargins(userId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.get(
        `${this.kiteBaseUrl}/user/margins`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      this.logger.error('Failed to fetch margins:', error.response?.data || error);
      throw new BadRequestException('Failed to fetch margins');
    }
  }

  // Get Profile
  async getProfile(userId: string) {
    const accessToken = await this.getAccessToken(userId);

    try {
      const response = await axios.get(
        `${this.kiteBaseUrl}/user/profile`,
        {
          headers: {
            'X-Kite-Version': '3',
            'Authorization': `token ${this.kiteApiKey}:${accessToken}`,
          },
          params: {
            api_key: this.kiteApiKey,
          },
        }
      );

      return response.data.data;
    } catch (error) {
      this.logger.error('Failed to fetch profile:', error.response?.data || error);
      throw new BadRequestException('Failed to fetch profile');
    }
  }

  // Disconnect Broker
  async disconnectBroker(userId: string) {
    await this.prisma.brokerConnection.update({
      where: { userId },
      data: { status: 'disconnected' },
    });

    return { success: true, message: 'Broker disconnected successfully' };
  }

  // Check Connection Status
  async getConnectionStatus(userId: string) {
    const connection = await this.prisma.brokerConnection.findUnique({
      where: { userId },
    });

    if (!connection) {
      return { connected: false, broker: null };
    }

    const isExpired = new Date() > connection.tokenExpiry;
    
    return {
      connected: connection.status === 'active' && !isExpired,
      broker: connection.broker,
      connectedAt: connection.createdAt,
      expiresAt: connection.tokenExpiry,
      needsReconnect: isExpired,
    };
  }

  // Sync Positions to Database
  async syncPositions(userId: string) {
    const positions = await this.getPositions(userId);
    
    // Store positions in database for tracking
    for (const position of positions.net) {
      if (position.quantity !== 0) {
        await this.prisma.brokerPosition.upsert({
          where: {
            userId_symbol_exchange: {
              userId,
              symbol: position.tradingsymbol,
              exchange: position.exchange,
            },
          },
          create: {
            userId,
            symbol: position.tradingsymbol,
            exchange: position.exchange,
            quantity: position.quantity,
            averagePrice: position.average_price,
            lastPrice: position.last_price,
            pnl: position.pnl,
            product: position.product,
          },
          update: {
            quantity: position.quantity,
            averagePrice: position.average_price,
            lastPrice: position.last_price,
            pnl: position.pnl,
          },
        });
      }
    }

    return { success: true, positionsCount: positions.net.length };
  }
}
