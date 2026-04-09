import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AdvancedOrdersController } from './advanced-orders.controller';
import { AdvancedOrdersService } from './advanced-orders.service';
import { PrismaModule } from '../../database/prisma.module';
import { BrokerModule } from '../broker/broker.module';

@Module({
  imports: [
    PrismaModule,
    BrokerModule,
    ScheduleModule.forRoot(),
  ],
  controllers: [AdvancedOrdersController],
  providers: [AdvancedOrdersService],
  exports: [AdvancedOrdersService],
})
export class AdvancedOrdersModule {}
