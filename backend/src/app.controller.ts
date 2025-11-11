import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { ServicesService } from './services/services.service';

@Controller()
@ApiTags('status')
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly servicesService: ServicesService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('status')
  @ApiOperation({ summary: 'Get service status (public)' })
  @ApiResponse({
    status: 200,
    description: 'Service status information',
  })
  async getStatus() {
    return this.servicesService.getAllServicesStatus();
  }
}
