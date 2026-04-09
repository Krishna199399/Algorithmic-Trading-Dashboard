import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BrokerService } from './broker.service';

@Controller('broker')
@UseGuards(JwtAuthGuard)
export class BrokerController {
  constructor(private readonly brokerService: BrokerService) {}

  // Get Zerodha login URL
  @Get('zerodha/login-url')
  getLoginUrl(@Request() req) {
    try {
      const loginUrl = this.brokerService.generateLoginUrl(req.user.userId);
      return {
        success: true,
        data: { loginUrl },
      };
    } catch (error) {
      throw error;
    }
  }

  // Handle OAuth callback
  @Post('zerodha/callback')
  async handleCallback(
    @Request() req,
    @Body() body: { request_token: string },
  ) {
    const connection = await this.brokerService.handleCallback(
      body.request_token,
      req.user.userId,
    );
    return {
      success: true,
      data: connection,
      message: 'Broker connected successfully',
    };
  }

  // Get connection status
  @Get('status')
  async getStatus(@Request() req) {
    const status = await this.brokerService.getConnectionStatus(req.user.userId);
    return {
      success: true,
      data: status,
    };
  }

  // Disconnect broker
  @Post('disconnect')
  async disconnect(@Request() req) {
    const result = await this.brokerService.disconnectBroker(req.user.userId);
    return result;
  }

  // Place order
  @Post('orders')
  async placeOrder(@Request() req, @Body() orderData: any) {
    const result = await this.brokerService.placeOrder(req.user.userId, orderData);
    return {
      success: true,
      data: result,
      message: 'Order placed successfully',
    };
  }

  // Modify order
  @Put('orders/:orderId')
  async modifyOrder(
    @Request() req,
    @Param('orderId') orderId: string,
    @Body() modifications: any,
  ) {
    const result = await this.brokerService.modifyOrder(
      req.user.userId,
      orderId,
      modifications,
    );
    return result;
  }

  // Cancel order
  @Delete('orders/:orderId')
  async cancelOrder(@Request() req, @Param('orderId') orderId: string) {
    const result = await this.brokerService.cancelOrder(req.user.userId, orderId);
    return result;
  }

  // Get orders
  @Get('orders')
  async getOrders(@Request() req) {
    const orders = await this.brokerService.getOrders(req.user.userId);
    return {
      success: true,
      data: orders,
    };
  }

  // Get positions
  @Get('positions')
  async getPositions(@Request() req) {
    const positions = await this.brokerService.getPositions(req.user.userId);
    return {
      success: true,
      data: positions,
    };
  }

  // Get holdings
  @Get('holdings')
  async getHoldings(@Request() req) {
    const holdings = await this.brokerService.getHoldings(req.user.userId);
    return {
      success: true,
      data: holdings,
    };
  }

  // Get margins/balance
  @Get('margins')
  async getMargins(@Request() req) {
    const margins = await this.brokerService.getMargins(req.user.userId);
    return {
      success: true,
      data: margins,
    };
  }

  // Get profile
  @Get('profile')
  async getProfile(@Request() req) {
    const profile = await this.brokerService.getProfile(req.user.userId);
    return {
      success: true,
      data: profile,
    };
  }

  // Sync positions
  @Post('sync/positions')
  async syncPositions(@Request() req) {
    const result = await this.brokerService.syncPositions(req.user.userId);
    return {
      success: true,
      data: result,
      message: 'Positions synced successfully',
    };
  }
}
