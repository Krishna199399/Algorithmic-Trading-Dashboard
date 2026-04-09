import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StrategyDeploymentService } from './strategy-deployment.service';

@Controller('strategy-deployment')
@UseGuards(JwtAuthGuard)
export class StrategyDeploymentController {
  constructor(
    private readonly deploymentService: StrategyDeploymentService,
  ) {}

  // Deploy a strategy
  @Post()
  async deployStrategy(@Request() req, @Body() data: any) {
    const deployment = await this.deploymentService.deployStrategy(
      req.user.userId,
      data,
    );
    return {
      success: true,
      data: deployment,
      message: 'Strategy deployed successfully',
    };
  }

  // Get user deployments
  @Get()
  async getUserDeployments(@Request() req) {
    const deployments = await this.deploymentService.getUserDeployments(
      req.user.userId,
    );
    return {
      success: true,
      data: deployments,
    };
  }

  // Get deployment details
  @Get(':id')
  async getDeploymentDetails(@Request() req, @Param('id') id: string) {
    const deployment = await this.deploymentService.getDeploymentDetails(
      req.user.userId,
      id,
    );
    return {
      success: true,
      data: deployment,
    };
  }

  // Get deployment statistics
  @Get(':id/stats')
  async getDeploymentStats(@Request() req, @Param('id') id: string) {
    const stats = await this.deploymentService.getDeploymentStats(
      req.user.userId,
      id,
    );
    return {
      success: true,
      data: stats,
    };
  }

  // Start deployment
  @Post(':id/start')
  async startDeployment(@Request() req, @Param('id') id: string) {
    const result = await this.deploymentService.startDeployment(
      req.user.userId,
      id,
    );
    return result;
  }

  // Stop deployment
  @Post(':id/stop')
  async stopDeployment(@Request() req, @Param('id') id: string) {
    const result = await this.deploymentService.stopDeployment(
      req.user.userId,
      id,
    );
    return result;
  }

  // Pause deployment
  @Post(':id/pause')
  async pauseDeployment(@Request() req, @Param('id') id: string) {
    const result = await this.deploymentService.pauseDeployment(
      req.user.userId,
      id,
    );
    return result;
  }
}
