import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getCurrentUser(@Request() req) {
    const user = await this.usersService.findById(req.user.userId);

    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        profile: user.profile,
        status: user.status,
        createdAt: user.createdAt,
      },
    };
  }
}
