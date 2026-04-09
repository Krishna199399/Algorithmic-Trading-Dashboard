import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UpdateUserDto, SendAnnouncementDto } from './dto/update-user.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private prisma: PrismaService) {}

  // Dashboard Statistics
  async getDashboardStats() {
    const [
      totalUsers,
      activeUsersToday,
      totalStrategies,
      totalBacktests,
      totalPaperPortfolios,
      totalTrades,
      recentUsers,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { status: { not: 'deleted' } },
      }),
      this.prisma.user.count({
        where: {
          status: { not: 'deleted' },
          lastLoginAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        },
      }),
      this.prisma.strategy.count(),
      this.prisma.backtest.count(),
      this.prisma.paperPortfolio.count(),
      this.prisma.trade.count(),
      this.prisma.user.count({
        where: {
          status: { not: 'deleted' },
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    return {
      totalUsers,
      activeUsersToday,
      totalStrategies,
      totalBacktests,
      totalPaperPortfolios,
      totalTrades,
      newUsersThisWeek: recentUsers,
    };
  }

  // User Management
  async getAllUsers(page: number = 1, limit: number = 20, status?: string) {
    const skip = (page - 1) * limit;
    
    // By default, exclude deleted users
    const where = status 
      ? { status } 
      : { status: { not: 'deleted' } };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        include: {
          profile: true,
          _count: {
            select: {
              strategies: true,
              portfolios: true,
              paperPortfolios: true,
              trades: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserDetails(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        strategies: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        portfolios: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        paperPortfolios: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            strategies: true,
            portfolios: true,
            paperPortfolios: true,
            orders: true,
            trades: true,
            alerts: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateUser(userId: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      include: {
        profile: true,
      },
    });

    // Log activity
    await this.logActivity({
      userId: null, // Admin user ID should be passed from controller
      action: 'UPDATE_USER',
      entity: 'User',
      entityId: userId,
      details: dto,
    });

    return user;
  }

  async deleteUser(userId: string) {
    // Delete user and all related data in a transaction
    await this.prisma.$transaction(async (tx) => {
      // Delete user's notifications
      await tx.notification.deleteMany({
        where: { userId },
      });

      // Delete user's alerts
      await tx.alert.deleteMany({
        where: { userId },
      });

      // Delete user's trades
      await tx.trade.deleteMany({
        where: { userId },
      });

      // Delete user's orders
      await tx.order.deleteMany({
        where: { userId },
      });

      // Delete user's paper positions
      const paperPortfolios = await tx.paperPortfolio.findMany({
        where: { userId },
        select: { id: true },
      });
      
      for (const portfolio of paperPortfolios) {
        await tx.paperPosition.deleteMany({
          where: { portfolioId: portfolio.id },
        });
      }

      // Delete user's paper portfolios
      await tx.paperPortfolio.deleteMany({
        where: { userId },
      });

      // Delete user's positions
      const portfolios = await tx.portfolio.findMany({
        where: { userId },
        select: { id: true },
      });
      
      for (const portfolio of portfolios) {
        await tx.position.deleteMany({
          where: { portfolioId: portfolio.id },
        });
      }

      // Delete user's portfolios
      await tx.portfolio.deleteMany({
        where: { userId },
      });

      // Delete user's backtest results
      const backtests = await tx.backtest.findMany({
        where: { userId },
        select: { id: true },
      });
      
      for (const backtest of backtests) {
        await tx.backtestResult.deleteMany({
          where: { backtestId: backtest.id },
        });
      }

      // Delete user's backtests
      await tx.backtest.deleteMany({
        where: { userId },
      });

      // Delete user's strategies
      await tx.strategy.deleteMany({
        where: { userId },
      });

      // Delete user's refresh tokens
      await tx.refreshToken.deleteMany({
        where: { userId },
      });

      // Delete user's profile
      await tx.userProfile.deleteMany({
        where: { userId },
      });

      // Finally, delete the user
      await tx.user.delete({
        where: { id: userId },
      });
    });

    await this.logActivity({
      userId: null,
      action: 'DELETE_USER',
      entity: 'User',
      entityId: userId,
    });

    return { success: true, message: 'User and all related data deleted permanently' };
  }

  // Strategy Management
  async getAllStrategies(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [strategies, total] = await Promise.all([
      this.prisma.strategy.findMany({
        where: {
          user: {
            status: { not: 'deleted' },
          },
        },
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              status: true,
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          _count: {
            select: {
              backtests: true,
              orders: true,
              trades: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.strategy.count({
        where: {
          user: {
            status: { not: 'deleted' },
          },
        },
      }),
    ]);

    return {
      strategies,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async deleteStrategy(strategyId: string) {
    await this.prisma.strategy.delete({
      where: { id: strategyId },
    });

    await this.logActivity({
      userId: null,
      action: 'DELETE_STRATEGY',
      entity: 'Strategy',
      entityId: strategyId,
    });

    return { success: true, message: 'Strategy deleted successfully' };
  }

  // Backtest Management
  async getAllBacktests(page: number = 1, limit: number = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [backtests, total] = await Promise.all([
      this.prisma.backtest.findMany({
        where,
        skip,
        take: limit,
        include: {
          strategy: {
            select: {
              id: true,
              name: true,
              user: {
                select: {
                  id: true,
                  email: true,
                },
              },
            },
          },
          results: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.backtest.count({ where }),
    ]);

    return {
      backtests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Portfolio Management
  async getAllPortfolios(page: number = 1, limit: number = 20, type?: string) {
    const skip = (page - 1) * limit;

    if (type === 'paper') {
      const [portfolios, total] = await Promise.all([
        this.prisma.paperPortfolio.findMany({
          skip,
          take: limit,
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profile: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
            _count: {
              select: {
                positions: true,
                orders: true,
                trades: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.paperPortfolio.count(),
      ]);

      return {
        portfolios,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    const [portfolios, total] = await Promise.all([
      this.prisma.portfolio.findMany({
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              profile: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          _count: {
            select: {
              positions: true,
              orders: true,
              trades: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.portfolio.count(),
    ]);

    return {
      portfolios,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Trade Monitoring
  async getAllTrades(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [trades, total] = await Promise.all([
      this.prisma.trade.findMany({
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
            },
          },
          portfolio: {
            select: {
              id: true,
              name: true,
            },
          },
          strategy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { executedAt: 'desc' },
      }),
      this.prisma.trade.count(),
    ]);

    return {
      trades,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTradeAnalytics() {
    const [totalTrades, totalVolume, winningTrades, losingTrades] = await Promise.all([
      this.prisma.trade.count(),
      this.prisma.trade.aggregate({
        _sum: {
          quantity: true,
        },
      }),
      this.prisma.trade.count({
        where: {
          pnl: {
            gt: 0,
          },
        },
      }),
      this.prisma.trade.count({
        where: {
          pnl: {
            lt: 0,
          },
        },
      }),
    ]);

    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

    return {
      totalTrades,
      totalVolume: totalVolume._sum.quantity || 0,
      winningTrades,
      losingTrades,
      winRate: winRate.toFixed(2),
    };
  }

  // System Monitoring
  async getSystemHealth() {
    try {
      // Check database
      await this.prisma.$queryRaw`SELECT 1`;
      const dbStatus = 'healthy';

      // Get database stats
      const [userCount, strategyCount, tradeCount] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.strategy.count(),
        this.prisma.trade.count(),
      ]);

      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          database: {
            status: dbStatus,
            stats: {
              users: userCount,
              strategies: strategyCount,
              trades: tradeCount,
            },
          },
          api: {
            status: 'healthy',
            uptime: process.uptime(),
          },
        },
      };
    } catch (error) {
      this.logger.error('System health check failed:', error);
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
      };
    }
  }

  async getActivityLogs(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.activityLog.count(),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Analytics
  async getUserGrowthData(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const users = await this.prisma.user.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Group by date
    const growthData = users.reduce((acc, user) => {
      const date = user.createdAt.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(growthData).map(([date, count]) => ({
      date,
      count,
    }));
  }

  async getTradingVolumeData(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const trades = await this.prisma.trade.findMany({
      where: {
        executedAt: {
          gte: startDate,
        },
      },
      select: {
        executedAt: true,
        quantity: true,
      },
      orderBy: {
        executedAt: 'asc',
      },
    });

    // Group by date
    const volumeData = trades.reduce((acc, trade) => {
      const date = trade.executedAt.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + Number(trade.quantity);
      return acc;
    }, {});

    return Object.entries(volumeData).map(([date, volume]) => ({
      date,
      volume,
    }));
  }

  // Notifications
  async sendAnnouncement(dto: SendAnnouncementDto) {
    const users = await this.prisma.user.findMany({
      where: { status: 'active' },
      select: { id: true },
    });

    const notifications = users.map((user) => ({
      userId: user.id,
      type: 'announcement',
      title: dto.title,
      message: dto.message,
      priority: dto.priority || 'medium',
    }));

    await this.prisma.notification.createMany({
      data: notifications,
    });

    await this.logActivity({
      userId: null,
      action: 'SEND_ANNOUNCEMENT',
      entity: 'Notification',
      details: dto,
    });

    return {
      success: true,
      message: `Announcement sent to ${users.length} users`,
    };
  }

  // Activity Logging
  private async logActivity(data: {
    userId: string | null;
    action: string;
    entity: string;
    entityId?: string;
    details?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    try {
      await this.prisma.activityLog.create({
        data,
      });
    } catch (error) {
      this.logger.error('Failed to log activity:', error);
    }
  }
}
