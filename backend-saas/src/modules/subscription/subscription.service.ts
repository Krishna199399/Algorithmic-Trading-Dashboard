import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as crypto from 'crypto';

// Use require for Razorpay (CommonJS module)
const Razorpay = require('razorpay');

@Injectable()
export class SubscriptionService {
  private razorpay: any;

  constructor(private prisma: PrismaService) {
    // Initialize Razorpay (Indian payment gateway)
    // Only initialize if keys are provided
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      try {
        this.razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
      } catch (error) {
        console.error('Failed to initialize Razorpay:', error);
        this.razorpay = null;
      }
    } else {
      console.warn('Razorpay keys not configured. Payment features will be disabled.');
      this.razorpay = null;
    }
  }

  // Get all subscription plans
  async getPlans() {
    return this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  // Get user's current subscription
  async getUserSubscription(userId: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        userId,
        status: 'active',
        endDate: { gte: new Date() },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!subscription) {
      // Return free plan if no subscription
      const freePlan = await this.prisma.subscriptionPlan.findUnique({
        where: { name: 'free' },
      });
      return { plan: freePlan, subscription: null };
    }

    return { plan: subscription.plan, subscription };
  }

  // Create payment order
  async createPaymentOrder(userId: string, planId: string) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw new NotFoundException('Plan not found');
    }

    if (Number(plan.price) === 0) {
      throw new BadRequestException('Cannot create payment for free plan');
    }

    // Check if Razorpay is initialized
    if (!this.razorpay) {
      throw new BadRequestException(
        'Payment gateway not configured. Please contact support.',
      );
    }

    try {
      // Create Razorpay order
      // Receipt must be max 40 characters
      const shortReceipt = `sub_${Date.now()}`.substring(0, 40);
      
      const order = await this.razorpay.orders.create({
        amount: Number(plan.price) * 100, // Convert to paise
        currency: 'INR',
        receipt: shortReceipt,
        notes: {
          userId,
          planId,
          planName: plan.name,
        },
      });

      console.log('Razorpay order created successfully:', order.id);

      // Create payment record
      const payment = await this.prisma.payment.create({
        data: {
          userId,
          amount: plan.price,
          currency: 'INR',
          paymentMethod: 'razorpay',
          paymentGateway: 'razorpay',
          gatewayOrderId: order.id,
          status: 'pending',
          description: `Subscription: ${plan.displayName}`,
          metadata: { planId, orderId: order.id },
        },
      });

      return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        paymentId: payment.id,
        key: process.env.RAZORPAY_KEY_ID,
      };
    } catch (error) {
      console.error('Razorpay order creation failed:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      
      // Check if it's a Razorpay API error
      if (error.error) {
        console.error('Razorpay API error:', error.error);
        throw new BadRequestException(
          `Payment gateway error: ${error.error.description || 'Please check your Razorpay credentials'}`,
        );
      }
      
      throw new BadRequestException(
        'Failed to create payment order. Please try again or contact support.',
      );
    }
  }

  // Verify payment and activate subscription
  async verifyPayment(
    userId: string,
    paymentId: string,
    data: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    },
  ) {
    // Verify signature
    const text = data.razorpay_order_id + '|' + data.razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(text)
      .digest('hex');

    if (expectedSignature !== data.razorpay_signature) {
      throw new BadRequestException('Invalid payment signature');
    }

    // Update payment record
    const payment = await this.prisma.payment.findFirst({
      where: {
        id: paymentId,
        userId,
        gatewayOrderId: data.razorpay_order_id,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'success',
        gatewayPaymentId: data.razorpay_payment_id,
        paidAt: new Date(),
      },
    });

    // Get plan details
    const planId = (payment.metadata as any).planId;
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw new NotFoundException('Plan not found');
    }

    // Calculate end date
    const startDate = new Date();
    const endDate = new Date();
    if (plan.billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (plan.billingCycle === 'yearly') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    // Cancel existing active subscriptions
    await this.prisma.subscription.updateMany({
      where: {
        userId,
        status: 'active',
      },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
      },
    });

    // Create new subscription
    const subscription = await this.prisma.subscription.create({
      data: {
        userId,
        planId: plan.id,
        status: 'active',
        startDate,
        endDate,
        autoRenew: true,
      },
    });

    // Link payment to subscription
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { subscriptionId: subscription.id },
    });

    return { success: true, subscription };
  }

  // Cancel subscription
  async cancelSubscription(userId: string, subscriptionId: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { id: subscriptionId, userId },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'cancelled',
        autoRenew: false,
        cancelledAt: new Date(),
      },
    });

    return { success: true, message: 'Subscription cancelled' };
  }

  // Check if user has access to feature
  async checkFeatureAccess(userId: string, feature: string): Promise<boolean> {
    const { plan } = await this.getUserSubscription(userId);

    if (!plan) return false;

    switch (feature) {
      case 'live_trading':
        return plan.name !== 'free';
      case 'advanced_orders':
        return plan.advancedOrders;
      case 'api_access':
        return plan.apiAccess;
      case 'priority_support':
        return plan.prioritySupport;
      default:
        return true;
    }
  }

  // Get usage limits
  async getUsageLimits(userId: string) {
    const { plan } = await this.getUserSubscription(userId);

    if (!plan) {
      return {
        maxStrategies: 1,
        maxDeployments: 0,
        advancedOrders: false,
        apiAccess: false,
      };
    }

    return {
      maxStrategies: plan.maxStrategies,
      maxDeployments: plan.maxDeployments,
      advancedOrders: plan.advancedOrders,
      apiAccess: plan.apiAccess,
    };
  }

  // Track broker commission
  async trackBrokerCommission(data: {
    userId: string;
    brokerOrderId: string;
    broker: string;
    symbol: string;
    quantity: number;
    orderValue: number;
  }) {
    // Commission rate: ₹3 per trade or 0.01% of order value (whichever is higher)
    const flatCommission = 3;
    const percentageCommission = data.orderValue * 0.0001; // 0.01%
    const commissionAmount = Math.max(flatCommission, percentageCommission);

    await this.prisma.brokerCommission.create({
      data: {
        userId: data.userId,
        brokerOrderId: data.brokerOrderId,
        broker: data.broker,
        symbol: data.symbol,
        quantity: data.quantity,
        orderValue: data.orderValue,
        commissionRate: 0.0001,
        commissionAmount,
        status: 'pending',
      },
    });

    return { commissionAmount };
  }

  // Get revenue statistics (Admin only)
  async getRevenueStats() {
    const [
      totalSubscriptions,
      activeSubscriptions,
      totalRevenue,
      monthlyRevenue,
      brokerCommissions,
    ] = await Promise.all([
      this.prisma.subscription.count(),
      this.prisma.subscription.count({ where: { status: 'active' } }),
      this.prisma.payment.aggregate({
        where: { status: 'success' },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          status: 'success',
          paidAt: {
            gte: new Date(new Date().setDate(1)), // First day of current month
          },
        },
        _sum: { amount: true },
      }),
      this.prisma.brokerCommission.aggregate({
        where: { status: 'paid' },
        _sum: { commissionAmount: true },
      }),
    ]);

    return {
      totalSubscriptions,
      activeSubscriptions,
      totalRevenue: Number(totalRevenue._sum.amount || 0),
      monthlyRevenue: Number(monthlyRevenue._sum.amount || 0),
      brokerCommissions: Number(brokerCommissions._sum.commissionAmount || 0),
    };
  }
}
