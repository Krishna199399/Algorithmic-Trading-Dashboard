import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AlertsService } from './alerts.service';
import { CreateAlertDto, UpdateAlertDto } from './dto/create-alert.dto';

@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private alertsService: AlertsService) {}

  @Get()
  async findAll(@Request() req) {
    const alerts = await this.alertsService.findAll(req.user.userId);
    return { success: true, data: alerts };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const alert = await this.alertsService.findOne(id, req.user.userId);
    return { success: true, data: alert };
  }

  @Post()
  async create(@Body() dto: CreateAlertDto, @Request() req) {
    const alert = await this.alertsService.create({
      ...dto,
      userId: req.user.userId,
    });
    return {
      success: true,
      data: alert,
      message: 'Alert created successfully',
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAlertDto,
    @Request() req,
  ) {
    await this.alertsService.update(id, req.user.userId, dto);
    return { success: true, message: 'Alert updated successfully' };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.alertsService.delete(id, req.user.userId);
    return { success: true, message: 'Alert deleted successfully' };
  }

  @Patch(':id/toggle')
  async toggleActive(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
    @Request() req,
  ) {
    await this.alertsService.toggleActive(id, req.user.userId, body.isActive);
    return {
      success: true,
      message: `Alert ${body.isActive ? 'activated' : 'deactivated'} successfully`,
    };
  }
}
