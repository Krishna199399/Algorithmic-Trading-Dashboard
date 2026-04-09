import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BrokerService } from '../broker/broker.service';

@Injectable()
export class StrategyDeploymentService {
  private readonly logger = new Logger(StrategyDeploymentService.name);
  private runningDeployments: Map<string, NodeJS.Timeout> = new Map();

  constructor(
    private prisma: PrismaService,
    private brokerService: BrokerService,
  ) {
    // Load and start all running deployments on service init
    this.initializeRunningDeployments();
  }

  // Initialize running deployments on startup
  private async initializeRunningDeployments() {
    const runningDeployments = await this.prisma.strategyDeployment.findMany({
      where: { status: 'running' },
      include: { strategy: true },
    });

    for (const deployment of runningDeployments) {
      this.startDeploymentExecution(deployment.id);
    }

    this.logger.log(`Initialized ${runningDeployments.length} running deployments`);
  }

  // Deploy a strategy
  async deployStrategy(userId: string, data: {
    strategyId: string;
    name: string;
    mode?: string;
    schedule?: any;
    dailyLossLimit?: number;
    maxPositions?: number;
    maxOrdersPerDay?: number;
    positionSizeLimit?: number;
    autoExecute?: boolean;
    requireApproval?: boolean;
  }) {
    // Verify strategy exists and belongs to user
    const strategy = await this.prisma.strategy.findFirst({
      where: { id: data.strategyId, userId },
    });

    if (!strategy) {
      throw new NotFoundException('Strategy not found');
    }

    // Check if strategy is already deployed
    const existingDeployment = await this.prisma.strategyDeployment.findFirst({
      where: {
        strategyId: data.strategyId,
        status: { in: ['running', 'paused'] },
      },
    });

    if (existingDeployment) {
      throw new BadRequestException('Strategy is already deployed');
    }

    // Create deployment
    const deployment = await this.prisma.strategyDeployment.create({
      data: {
        userId,
        strategyId: data.strategyId,
        name: data.name,
        mode: data.mode || 'manual',
        schedule: data.schedule || null,
        dailyLossLimit: data.dailyLossLimit,
        maxPositions: data.maxPositions || 5,
        maxOrdersPerDay: data.maxOrdersPerDay || 50,
        positionSizeLimit: data.positionSizeLimit,
        autoExecute: data.autoExecute !== false,
        requireApproval: data.requireApproval || false,
        status: 'stopped',
        deployedAt: new Date(),
      },
      include: { strategy: true },
    });

    await this.logExecution(deployment.id, 'INFO', 'DEPLOYMENT_CREATED', 'Strategy deployment created');

    return deployment;
  }

  // Start a deployment
  async startDeployment(userId: string, deploymentId: string) {
    const deployment = await this.prisma.strategyDeployment.findFirst({
      where: { id: deploymentId, userId },
      include: { strategy: true },
    });

    if (!deployment) {
      throw new NotFoundException('Deployment not found');
    }

    if (deployment.status === 'running') {
      throw new BadRequestException('Deployment is already running');
    }

    // Update status to running
    await this.prisma.strategyDeployment.update({
      where: { id: deploymentId },
      data: {
        status: 'running',
        lastRunAt: new Date(),
      },
    });

    // Start execution based on mode
    this.startDeploymentExecution(deploymentId);

    await this.logExecution(deploymentId, 'SUCCESS', 'DEPLOYMENT_STARTED', 'Strategy deployment started');

    return { success: true, message: 'Deployment started successfully' };
  }

  // Stop a deployment
  async stopDeployment(userId: string, deploymentId: string) {
    const deployment = await this.prisma.strategyDeployment.findFirst({
      where: { id: deploymentId, userId },
    });

    if (!deployment) {
      throw new NotFoundException('Deployment not found');
    }

    // Stop execution
    this.stopDeploymentExecution(deploymentId);

    // Update status
    await this.prisma.strategyDeployment.update({
      where: { id: deploymentId },
      data: {
        status: 'stopped',
        stoppedAt: new Date(),
      },
    });

    await this.logExecution(deploymentId, 'INFO', 'DEPLOYMENT_STOPPED', 'Strategy deployment stopped');

    return { success: true, message: 'Deployment stopped successfully' };
  }

  // Pause a deployment
  async pauseDeployment(userId: string, deploymentId: string) {
    const deployment = await this.prisma.strategyDeployment.findFirst({
      where: { id: deploymentId, userId },
    });

    if (!deployment) {
      throw new NotFoundException('Deployment not found');
    }

    this.stopDeploymentExecution(deploymentId);

    await this.prisma.strategyDeployment.update({
      where: { id: deploymentId },
      data: { status: 'paused' },
    });

    await this.logExecution(deploymentId, 'INFO', 'DEPLOYMENT_PAUSED', 'Strategy deployment paused');

    return { success: true, message: 'Deployment paused successfully' };
  }

  // Get user deployments
  async getUserDeployments(userId: string) {
    return this.prisma.strategyDeployment.findMany({
      where: { userId },
      include: {
        strategy: {
          select: {
            id: true,
            name: true,
            type: true,
            symbols: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get deployment details
  async getDeploymentDetails(userId: string, deploymentId: string) {
    const deployment = await this.prisma.strategyDeployment.findFirst({
      where: { id: deploymentId, userId },
      include: {
        strategy: true,
        signals: {
          orderBy: { generatedAt: 'desc' },
          take: 50,
        },
        executionLogs: {
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });

    if (!deployment) {
      throw new NotFoundException('Deployment not found');
    }

    return deployment;
  }

  // Get deployment statistics
  async getDeploymentStats(userId: string, deploymentId: string) {
    const deployment = await this.prisma.strategyDeployment.findFirst({
      where: { id: deploymentId, userId },
    });

    if (!deployment) {
      throw new NotFoundException('Deployment not found');
    }

    const signals = await this.prisma.strategySignal.groupBy({
      by: ['status'],
      where: { deploymentId },
      _count: true,
    });

    const recentSignals = await this.prisma.strategySignal.findMany({
      where: { deploymentId },
      orderBy: { generatedAt: 'desc' },
      take: 10,
    });

    return {
      deployment,
      signalStats: signals,
      recentSignals,
    };
  }

  // Execute strategy and generate signals
  private async executeStrategy(deploymentId: string) {
    try {
      const deployment = await this.prisma.strategyDeployment.findUnique({
        where: { id: deploymentId },
        include: { strategy: true },
      });

      if (!deployment || deployment.status !== 'running') {
        return;
      }

      await this.logExecution(deploymentId, 'INFO', 'STRATEGY_EXECUTION_STARTED', 'Strategy execution started');

      // Check risk limits
      const canExecute = await this.checkRiskLimits(deployment);
      if (!canExecute) {
        await this.logExecution(deploymentId, 'WARNING', 'RISK_LIMIT_EXCEEDED', 'Risk limits exceeded, skipping execution');
        return;
      }

      // Generate signals based on strategy logic
      // This is a placeholder - you'll implement actual strategy logic
      const signals = await this.generateSignals(deployment);

      if (signals.length > 0) {
        await this.logExecution(deploymentId, 'INFO', 'SIGNALS_GENERATED', `Generated ${signals.length} signals`);

        // Auto-execute if enabled
        if (deployment.autoExecute && !deployment.requireApproval) {
          for (const signal of signals) {
            await this.executeSignal(deployment, signal);
          }
        }
      }

      // Update last run time
      await this.prisma.strategyDeployment.update({
        where: { id: deploymentId },
        data: { lastRunAt: new Date() },
      });

    } catch (error) {
      this.logger.error(`Error executing strategy ${deploymentId}:`, error);
      await this.logExecution(deploymentId, 'ERROR', 'EXECUTION_FAILED', error.message);
    }
  }

  // Generate signals (placeholder - implement actual logic)
  private async generateSignals(deployment: any): Promise<any[]> {
    // This is where you'd implement your strategy logic
    // For now, return empty array
    // In real implementation, you'd:
    // 1. Fetch market data
    // 2. Run strategy indicators
    // 3. Generate buy/sell signals
    return [];
  }

  // Execute a signal
  private async executeSignal(deployment: any, signal: any) {
    try {
      // Place order through broker
      const orderData = {
        tradingsymbol: signal.symbol,
        exchange: 'NSE' as const,
        transaction_type: signal.action as 'BUY' | 'SELL',
        quantity: Number(signal.quantity),
        order_type: 'MARKET' as const,
        product: 'MIS' as const,
      };

      const result = await this.brokerService.placeOrder(deployment.userId, orderData);

      // Update signal status
      await this.prisma.strategySignal.update({
        where: { id: signal.id },
        data: {
          status: 'executed',
          executedAt: new Date(),
          orderId: result.orderId,
        },
      });

      // Update deployment stats
      await this.prisma.strategyDeployment.update({
        where: { id: deployment.id },
        data: {
          totalOrders: { increment: 1 },
          successfulOrders: { increment: 1 },
        },
      });

      await this.logExecution(deployment.id, 'SUCCESS', 'ORDER_PLACED', `Order placed: ${result.orderId}`);

    } catch (error) {
      this.logger.error(`Error executing signal:`, error);
      
      await this.prisma.strategySignal.update({
        where: { id: signal.id },
        data: { status: 'failed' },
      });

      await this.prisma.strategyDeployment.update({
        where: { id: deployment.id },
        data: {
          totalOrders: { increment: 1 },
          failedOrders: { increment: 1 },
        },
      });

      await this.logExecution(deployment.id, 'ERROR', 'ORDER_FAILED', error.message);
    }
  }

  // Check risk limits
  private async checkRiskLimits(deployment: any): Promise<boolean> {
    // Check daily loss limit
    if (deployment.dailyLossLimit) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const todayPnl = await this.prisma.strategySignal.aggregate({
        where: {
          deploymentId: deployment.id,
          executedAt: { gte: todayStart },
        },
        _sum: { executionPrice: true },
      });

      if (todayPnl._sum.executionPrice && Number(todayPnl._sum.executionPrice) < -Number(deployment.dailyLossLimit)) {
        return false;
      }
    }

    // Check max orders per day
    if (deployment.maxOrdersPerDay) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const todayOrders = await this.prisma.strategySignal.count({
        where: {
          deploymentId: deployment.id,
          executedAt: { gte: todayStart },
        },
      });

      if (todayOrders >= deployment.maxOrdersPerDay) {
        return false;
      }
    }

    return true;
  }

  // Start deployment execution
  private startDeploymentExecution(deploymentId: string) {
    // Stop existing execution if any
    this.stopDeploymentExecution(deploymentId);

    // Execute immediately
    this.executeStrategy(deploymentId);

    // Set up interval for continuous execution (every 5 minutes)
    const interval = setInterval(() => {
      this.executeStrategy(deploymentId);
    }, 5 * 60 * 1000); // 5 minutes

    this.runningDeployments.set(deploymentId, interval);
    this.logger.log(`Started execution for deployment: ${deploymentId}`);
  }

  // Stop deployment execution
  private stopDeploymentExecution(deploymentId: string) {
    const interval = this.runningDeployments.get(deploymentId);
    if (interval) {
      clearInterval(interval);
      this.runningDeployments.delete(deploymentId);
      this.logger.log(`Stopped execution for deployment: ${deploymentId}`);
    }
  }

  // Log execution
  private async logExecution(deploymentId: string, level: string, action: string, message: string, details?: any) {
    await this.prisma.executionLog.create({
      data: {
        deploymentId,
        level,
        action,
        message,
        details: details || null,
      },
    });
  }

  // Cron job to check and execute scheduled deployments
  @Cron(CronExpression.EVERY_MINUTE)
  async checkScheduledDeployments() {
    const now = new Date();
    
    const scheduledDeployments = await this.prisma.strategyDeployment.findMany({
      where: {
        status: 'running',
        mode: 'scheduled',
        nextRunAt: { lte: now },
      },
    });

    for (const deployment of scheduledDeployments) {
      await this.executeStrategy(deployment.id);
    }
  }
}
