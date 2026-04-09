import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MarketDataGateway } from './websocket.gateway';
import { PrismaModule } from '../../database/prisma.module';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  providers: [MarketDataGateway],
  exports: [MarketDataGateway],
})
export class WebSocketModule {}
