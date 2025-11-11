import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('services')
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new service to monitor' })
  @ApiResponse({ status: 201, description: 'Service created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createServiceDto: CreateServiceDto) {
    return this.servicesService.create(createServiceDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all services (public)' })
  @ApiResponse({ status: 200, description: 'List of services' })
  findAll() {
    return this.servicesService.findAll();
  }

  @Get('status')
  @ApiOperation({ summary: 'Get status of all services (public)' })
  @ApiResponse({ status: 200, description: 'Status of all services' })
  getStatus() {
    return this.servicesService.getAllServicesStatus();
  }

  @Get('incidents')
  @ApiOperation({ summary: 'Get all incidents across all services (public)' })
  @ApiResponse({ status: 200, description: 'All incidents list' })
  getAllIncidents() {
    return this.servicesService.getAllIncidents();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a service by ID' })
  @ApiResponse({ status: 200, description: 'Service details' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  findOne(@Param('id') id: string) {
    return this.servicesService.findOne(id);
  }

  @Get(':id/checks')
  @ApiOperation({ summary: 'Get recent status checks for a service (public)' })
  @ApiResponse({ status: 200, description: 'Recent status checks' })
  getChecks(@Param('id') id: string) {
    return this.servicesService.getRecentChecks(id);
  }

  @Get(':id/incidents')
  @ApiOperation({ summary: 'Get incidents for a service (public)' })
  @ApiResponse({ status: 200, description: 'Incidents list' })
  getIncidents(@Param('id') id: string) {
    return this.servicesService.getIncidents(id);
  }

  @Get(':id/maintenance')
  @ApiOperation({ summary: 'Get maintenance windows for a service (public)' })
  @ApiResponse({ status: 200, description: 'Maintenance windows list' })
  getMaintenance(@Param('id') id: string) {
    return this.servicesService.getMaintenanceWindows(id);
  }

  @Post(':id/check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Manually trigger a status check for a service' })
  @ApiResponse({ status: 200, description: 'Status check completed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  checkService(@Param('id') id: string) {
    return this.servicesService.checkService(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a service' })
  @ApiResponse({ status: 200, description: 'Service updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  update(@Param('id') id: string, @Body() updateServiceDto: UpdateServiceDto) {
    return this.servicesService.update(id, updateServiceDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a service' })
  @ApiResponse({ status: 200, description: 'Service deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  remove(@Param('id') id: string) {
    return this.servicesService.remove(id);
  }
}

