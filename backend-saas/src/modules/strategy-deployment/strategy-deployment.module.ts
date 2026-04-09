import { Module } from '@nestjs/common';
import { StrategyDeploymentService } from './strategy-deployment.service';
import { StrategyDeploymentController } from './strategy-deployment.controller';
import { PrismaModule } from '../../database/prisma.module';
import { BrokerModule } from '../broker/broker.module';

@Module({
  imports: [PrismaModule, BrokerModule],
  controllers: [StrategyDeploymentController],
  providers: [StrategyDeploymentService],
  exports: [StrategyDeploymentService],
})
export class StrategyDeploymentModule {}
