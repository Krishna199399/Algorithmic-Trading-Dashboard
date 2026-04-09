import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('subscription')
@UseGuards(JwtAuthGuard)
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('plans')
  async getPlans() {
    return this.subscriptionService.getPlans();
  }

  @Get('my-subscription')
  async getMySubscription(@Request() req) {
    return this.subscriptionService.getUserSubscription(req.user.userId);
  }

  @Post('create-order')
  async createOrder(@Request() req, @Body() body: { planId: string }) {
    return this.subscriptionService.createPaymentOrder(req.user.userId, body.planId);
  }

  @Post('verify-payment/:paymentId')
  async verifyPayment(
    @Request() req,
    @Param('paymentId') paymentId: string,
    @Body() body: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
  ) {
    return this.subscriptionService.verifyPayment(req.user.userId, paymentId, body);
  }

  @Post('cancel/:subscriptionId')
  async cancelSubscription(
    @Request() req,
    @Param('subscriptionId') subscriptionId: string,
  ) {
    return this.subscriptionService.cancelSubscription(req.user.userId, subscriptionId);
  }

  @Get('feature-access/:feature')
  async checkFeatureAccess(@Request() req, @Param('feature') feature: string) {
    const hasAccess = await this.subscriptionService.checkFeatureAccess(
      req.user.userId,
      feature,
    );
    return { hasAccess };
  }

  @Get('usage-limits')
  async getUsageLimits(@Request() req) {
    return this.subscriptionService.getUsageLimits(req.user.userId);
  }
}
