import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Res,
  Header,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CreateMaintenanceWindowDto } from './dto/create-maintenance-window.dto';
import { UpdateMaintenanceWindowDto } from './dto/update-maintenance-window.dto';
import { AddMaintenanceUpdateDto } from './dto/add-maintenance-update.dto';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { AddIncidentUpdateDto } from './dto/add-incident-update.dto';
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

  @Get('twiml/incident/:incidentId')
  @Header('Content-Type', 'application/xml')
  @ApiOperation({ summary: 'Get TwiML for incident call (public webhook)' })
  @ApiResponse({ status: 200, description: 'TwiML XML response', content: { 'application/xml': {} } })
  async getIncidentTwiML(@Param('incidentId') incidentId: string, @Res() res: Response) {
    const twiml = await this.servicesService.getIncidentTwiML(incidentId);
    res.set('Content-Type', 'application/xml');
    return res.send(twiml);
  }

  @Get('incidents/:incidentId')
  @ApiOperation({ summary: 'Get an incident by ID (public)' })
  @ApiResponse({ status: 200, description: 'Incident details' })
  @ApiResponse({ status: 404, description: 'Incident not found' })
  getIncident(@Param('incidentId') incidentId: string) {
    return this.servicesService.getIncident(incidentId);
  }

  @Get('maintenance')
  @ApiOperation({ summary: 'Get all maintenance windows across all services (public)' })
  @ApiResponse({ status: 200, description: 'All maintenance windows list' })
  getAllMaintenance() {
    return this.servicesService.getAllMaintenanceWindows();
  }

  @Get('maintenance/:windowId')
  @ApiOperation({ summary: 'Get a maintenance window by ID (public)' })
  @ApiResponse({ status: 200, description: 'Maintenance window details' })
  @ApiResponse({ status: 404, description: 'Maintenance window not found' })
  getMaintenanceWindow(@Param('windowId') windowId: string) {
    return this.servicesService.getMaintenanceWindow(windowId);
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

  @Post(':id/maintenance')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a maintenance window for a service' })
  @ApiResponse({ status: 201, description: 'Maintenance window created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  createMaintenance(@Param('id') id: string, @Body() dto: CreateMaintenanceWindowDto) {
    return this.servicesService.createMaintenanceWindow(id, dto);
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

  @Patch('maintenance/:windowId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a maintenance window' })
  @ApiResponse({ status: 200, description: 'Maintenance window updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Maintenance window not found' })
  updateMaintenanceWindow(@Param('windowId') windowId: string, @Body() dto: UpdateMaintenanceWindowDto) {
    return this.servicesService.updateMaintenanceWindow(windowId, dto);
  }

  @Delete('maintenance/:windowId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a maintenance window' })
  @ApiResponse({ status: 200, description: 'Maintenance window deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Maintenance window not found' })
  deleteMaintenanceWindow(@Param('windowId') windowId: string) {
    return this.servicesService.deleteMaintenanceWindow(windowId);
  }

  @Post('maintenance/:windowId/updates')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add an update to a maintenance window' })
  @ApiResponse({ status: 201, description: 'Update added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Maintenance window not found' })
  addMaintenanceUpdate(@Param('windowId') windowId: string, @Body() dto: AddMaintenanceUpdateDto) {
    return this.servicesService.addMaintenanceUpdate(windowId, dto);
  }

  @Patch('incidents/:incidentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an incident' })
  @ApiResponse({ status: 200, description: 'Incident updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Incident not found' })
  updateIncident(@Param('incidentId') incidentId: string, @Body() dto: UpdateIncidentDto) {
    return this.servicesService.updateIncident(incidentId, dto);
  }

  @Post('incidents/:incidentId/updates')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add an update to an incident' })
  @ApiResponse({ status: 201, description: 'Update added successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Incident not found' })
  addIncidentUpdate(@Param('incidentId') incidentId: string, @Body() dto: AddIncidentUpdateDto) {
    return this.servicesService.addIncidentUpdate(incidentId, dto);
  }

  @Post(':id/incidents')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create an incident for a service' })
  @ApiResponse({ status: 201, description: 'Incident created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Service not found' })
  createIncident(@Param('id') id: string, @Body() dto: CreateIncidentDto) {
    return this.servicesService.createIncident(id, dto);
  }
}

