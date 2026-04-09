import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { StrategiesService } from './strategies.service';
import { getAllTemplates, getTemplateById } from './strategy-templates';

@Controller('strategies')
@UseGuards(JwtAuthGuard)
export class StrategiesController {
  constructor(private strategiesService: StrategiesService) {}

  // Template routes MUST come before :id routes
  @Get('templates')
  getTemplates() {
    return {
      success: true,
      data: getAllTemplates(),
      count: getAllTemplates().length,
    };
  }

  @Get('templates/:id')
  getTemplate(@Param('id') id: string) {
    const template = getTemplateById(id);
    if (!template) {
      return { success: false, message: 'Template not found' };
    }
    return { success: true, data: template };
  }

  @Post('from-template/:templateId')
  async createFromTemplate(
    @Param('templateId') templateId: string,
    @Request() req,
    @Body() customizations?: any,
  ) {
    console.log('Creating strategy from template:', templateId);
    console.log('User ID:', req.user.userId);
    console.log('Customizations:', customizations);
    
    const template = getTemplateById(templateId);
    if (!template) {
      console.log('Template not found:', templateId);
      return { success: false, message: 'Template not found' };
    }

    console.log('Found template:', template.name);

    // Create strategy from template
    const strategyData = {
      name: customizations?.name || `${template.name} (Copy)`,
      description: customizations?.description || template.description,
      type: template.type,
      symbols: customizations?.symbols || template.symbols,
      timeframe: customizations?.timeframe || template.timeframe,
      config: template.config,
      riskParameters: customizations?.riskParameters || template.riskParameters,
      isPublic: false,
    };

    console.log('Creating strategy with data:', strategyData);

    try {
      const strategy = await this.strategiesService.create(req.user.userId, strategyData);
      console.log('Strategy created successfully:', strategy.id);
      return { success: true, data: strategy, message: 'Strategy created from template' };
    } catch (error) {
      console.error('Error creating strategy:', error);
      return { success: false, message: error.message || 'Failed to create strategy' };
    }
  }

  // General routes come after specific routes
  @Get()
  async findAll(@Request() req) {
    const strategies = await this.strategiesService.findAll(req.user.userId);
    return { success: true, data: strategies };
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const strategy = await this.strategiesService.findOne(id, req.user.userId);
    return { success: true, data: strategy };
  }

  @Post()
  async create(@Body() data: any, @Request() req) {
    const strategy = await this.strategiesService.create(req.user.userId, data);
    return { success: true, data: strategy, message: 'Strategy created' };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: any, @Request() req) {
    await this.strategiesService.update(id, req.user.userId, data);
    return { success: true, message: 'Strategy updated' };
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req) {
    await this.strategiesService.delete(id, req.user.userId);
    return { success: true, message: 'Strategy deleted' };
  }
}
