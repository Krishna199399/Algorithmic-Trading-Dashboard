import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class StrategiesService {
  constructor(private prisma: PrismaService) {}

  async findAll(userId: string) {
    return this.prisma.strategy.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string) {
    return this.prisma.strategy.findFirst({
      where: { id, userId },
    });
  }

  async create(userId: string, data: any) {
    return this.prisma.strategy.create({
      data: {
        userId,
        ...data,
      },
    });
  }

  async update(id: string, userId: string, data: any) {
    return this.prisma.strategy.updateMany({
      where: { id, userId },
      data,
    });
  }

  async delete(id: string, userId: string) {
    return this.prisma.strategy.deleteMany({
      where: { id, userId },
    });
  }
}
