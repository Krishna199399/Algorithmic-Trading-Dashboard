import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class PositionsService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string, portfolioId?: string) {
    const where: any = { 
      portfolio: { userId },
      status: 'open',
    };
    
    if (portfolioId) where.portfolioId = portfolioId;

    return this.prisma.position.findMany({
      where,
      orderBy: { openedAt: 'desc' },
      include: {
        portfolio: { select: { name: true } },
      },
    });
  }

  async findOne(id: string, userId: string) {
    const position = await this.prisma.position.findFirst({
      where: { 
        id,
        portfolio: { userId },
      },
      include: {
        portfolio: true,
      },
    });

    if (!position) {
      throw new NotFoundException('Position not found');
    }

    return position;
  }

  async updatePrice(id: string, userId: string, currentPrice: number) {
    const position = await this.findOne(id, userId);

    const unrealizedPnl = (currentPrice - Number(position.avgEntryPrice)) * Number(position.quantity);

    return this.prisma.position.update({
      where: { id },
      data: {
        currentPrice,
        unrealizedPnl,
      },
    });
  }

  async close(id: string, userId: string, closePrice: number) {
    const position = await this.findOne(id, userId);

    const realizedPnl = (closePrice - Number(position.avgEntryPrice)) * Number(position.quantity);

    return this.prisma.position.update({
      where: { id },
      data: {
        status: 'closed',
        closedAt: new Date(),
        realizedPnl,
      },
    });
  }
}
