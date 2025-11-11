import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CreateMaintenanceWindowDto } from './dto/create-maintenance-window.dto';
import { UpdateMaintenanceWindowDto } from './dto/update-maintenance-window.dto';
import { AddMaintenanceUpdateDto } from './dto/add-maintenance-update.dto';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { AddIncidentUpdateDto } from './dto/add-incident-update.dto';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { WebhookService } from './webhook.service';
import { CallService } from './call.service';

@Injectable()
export class ServicesService {
  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
    private webhookService: WebhookService,
    private callService: CallService,
  ) {}

  async create(createServiceDto: CreateServiceDto) {
    return this.prisma.service.create({
      data: {
        name: createServiceDto.name,
        url: createServiceDto.url,
        type: createServiceDto.type,
        checkInterval: createServiceDto.checkInterval || 60,
        timeout: createServiceDto.timeout || 5000,
        expectedStatus: createServiceDto.expectedStatus,
        isActive: createServiceDto.isActive ?? true,
      },
    });
  }

  async findAll() {
    return this.prisma.service.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        statusChecks: {
          take: 10,
          orderBy: { checkedAt: 'desc' },
        },
      },
    });

    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }

    return service;
  }

  async update(id: string, updateServiceDto: UpdateServiceDto) {
    const service = await this.findOne(id);
    
    return this.prisma.service.update({
      where: { id },
      data: updateServiceDto,
    });
  }

  async remove(id: string) {
    const service = await this.findOne(id);
    
    return this.prisma.service.delete({
      where: { id },
    });
  }

  async checkService(serviceId: string) {
    const service = await this.findOne(serviceId);

    if (!service.isActive) {
      throw new Error('Service is not active');
    }

    const startTime = Date.now();
    let status: 'operational' | 'degraded' | 'down' = 'down';
    let statusCode: number | null = null;
    let errorMessage: string | null = null;

    try {
      if (service.type === 'http' || service.type === 'https') {
        const response = await firstValueFrom(
          this.httpService.get(service.url, {
            timeout: service.timeout,
            validateStatus: () => true, // Don't throw on any status code
          }),
        );

        statusCode = response.status;
        const responseTime = Date.now() - startTime;

        if (service.expectedStatus) {
          if (response.status === service.expectedStatus) {
            status = responseTime < service.timeout * 0.8 ? 'operational' : 'degraded';
          } else {
            status = 'down';
            errorMessage = `Expected status ${service.expectedStatus}, got ${response.status}`;
          }
        } else {
          // Default: 2xx is operational, 3xx/4xx is degraded, 5xx is down
          if (response.status >= 200 && response.status < 300) {
            status = responseTime < service.timeout * 0.8 ? 'operational' : 'degraded';
          } else if (response.status >= 300 && response.status < 500) {
            status = 'degraded';
            errorMessage = `HTTP ${response.status}`;
          } else {
            status = 'down';
            errorMessage = `HTTP ${response.status}`;
          }
        }

        // Save status check
        await this.prisma.statusCheck.create({
          data: {
            serviceId: service.id,
            status,
            responseTime,
            statusCode,
            errorMessage,
          },
        });

        return {
          serviceId: service.id,
          status,
          responseTime,
          statusCode,
          errorMessage,
          checkedAt: new Date(),
        };
      } else {
        throw new Error(`Service type ${service.type} is not yet supported`);
      }
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      if (error instanceof AxiosError) {
        errorMessage = error.message;
        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
          status = 'down';
        } else {
          status = 'degraded';
        }
      } else {
        errorMessage = error instanceof Error ? error.message : 'Unknown error';
        status = 'down';
      }

      await this.prisma.statusCheck.create({
        data: {
          serviceId: service.id,
          status,
          responseTime,
          statusCode,
          errorMessage,
        },
      });

      return {
        serviceId: service.id,
        status,
        responseTime,
        statusCode,
        errorMessage,
        checkedAt: new Date(),
      };
    }
  }

  async getServiceStatus(serviceId: string) {
    const service = await this.findOne(serviceId);

    // Get recent status checks
    const recentChecks = await this.prisma.statusCheck.findMany({
      where: { serviceId },
      orderBy: { checkedAt: 'desc' },
      take: 100, // Last 100 checks for uptime calculation
    });

    if (recentChecks.length === 0) {
      return {
        id: service.id,
        name: service.name,
        status: 'down' as const,
        uptime: 0,
        lastChecked: service.updatedAt.toISOString(),
        responseTime: null,
      };
    }

    const latestCheck = recentChecks[0];
    const operationalCount = recentChecks.filter(
      (check) => check.status === 'operational',
    ).length;
    const uptime = (operationalCount / recentChecks.length) * 100;

    // Calculate average response time from operational checks
    const operationalChecks = recentChecks.filter(
      (check) => check.status === 'operational' && check.responseTime !== null,
    );
    const avgResponseTime =
      operationalChecks.length > 0
        ? Math.round(
            operationalChecks.reduce(
              (sum, check) => sum + (check.responseTime || 0),
              0,
            ) / operationalChecks.length,
          )
        : null;

    return {
      id: service.id,
      name: service.name,
      status: latestCheck.status as 'operational' | 'degraded' | 'down' | 'maintenance',
      uptime: Math.round(uptime * 100) / 100,
      lastChecked: latestCheck.checkedAt.toISOString(),
      responseTime: avgResponseTime,
    };
  }

  async getAllServicesStatus() {
    const services = await this.findAll();
    
    const statusPromises = services.map((service) =>
      this.getServiceStatus(service.id),
    );

    const statuses = await Promise.all(statusPromises);

    const overallStatus = statuses.every((s) => s.status === 'operational')
      ? 'operational'
      : statuses.some((s) => s.status === 'degraded')
        ? 'degraded'
        : 'down';

    return {
      overall: overallStatus,
      services: statuses,
      updatedAt: new Date().toISOString(),
    };
  }

  async getRecentChecks(serviceId: string) {
    return this.prisma.statusCheck.findMany({
      where: { serviceId },
      orderBy: { checkedAt: 'desc' },
      take: 250,
    });
  }

  async getIncidents(serviceId: string) {
    return (this.prisma as any).incident.findMany({
      where: { serviceId },
      include: {
        updates: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { startedAt: 'desc' },
      take: 100,
    });
  }

  async getAllIncidents() {
    try {
      return await (this.prisma as any).incident.findMany({
        include: {
          service: {
            select: {
              id: true,
              name: true,
            },
          },
          updates: {
            orderBy: { createdAt: 'desc' },
            take: 5, // Latest 5 updates
          },
        },
        orderBy: { startedAt: 'desc' },
        take: 100,
      });
    } catch (error) {
      console.error('Error fetching incidents:', error);
      // If updates table doesn't exist yet, try without it
      try {
        return await (this.prisma as any).incident.findMany({
          include: {
            service: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { startedAt: 'desc' },
          take: 100,
        });
      } catch (fallbackError) {
        console.error('Error fetching incidents (fallback):', fallbackError);
        throw error; // Throw original error
      }
    }
  }

  async getIncident(id: string) {
    const incident = await (this.prisma as any).incident.findUnique({
      where: { id },
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        updates: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!incident) {
      throw new NotFoundException(`Incident with ID ${id} not found`);
    }

    return incident;
  }

  async getMaintenanceWindows(serviceId: string) {
    return (this.prisma as any).maintenanceWindow.findMany({
      where: { serviceId },
      include: {
        updates: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { startsAt: 'desc' },
      take: 100,
    });
  }

  async getMaintenanceWindow(id: string) {
    const window = await (this.prisma as any).maintenanceWindow.findUnique({
      where: { id },
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        updates: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!window) {
      throw new NotFoundException(`Maintenance window with ID ${id} not found`);
    }

    return window;
  }

  async createMaintenanceWindow(serviceId: string, dto: CreateMaintenanceWindowDto) {
    // Verify service exists
    await this.findOne(serviceId);

    return (this.prisma as any).maintenanceWindow.create({
      data: {
        serviceId,
        title: dto.title,
        description: dto.description,
        status: dto.status || 'scheduled',
        startsAt: new Date(dto.startsAt),
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
      },
      include: {
        updates: true,
      },
    });
  }

  async updateMaintenanceWindow(id: string, dto: UpdateMaintenanceWindowDto) {
    await this.getMaintenanceWindow(id);

    const updateData: any = {};
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.startsAt !== undefined) updateData.startsAt = new Date(dto.startsAt);
    if (dto.endsAt !== undefined) updateData.endsAt = dto.endsAt ? new Date(dto.endsAt) : null;

    return (this.prisma as any).maintenanceWindow.update({
      where: { id },
      data: updateData,
      include: {
        updates: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async deleteMaintenanceWindow(id: string) {
    await this.getMaintenanceWindow(id);

    return (this.prisma as any).maintenanceWindow.delete({
      where: { id },
    });
  }

  async addMaintenanceUpdate(maintenanceWindowId: string, dto: AddMaintenanceUpdateDto) {
    await this.getMaintenanceWindow(maintenanceWindowId);

    return (this.prisma as any).maintenanceUpdate.create({
      data: {
        maintenanceWindowId,
        message: dto.message,
      },
    });
  }

  async getAllMaintenanceWindows() {
    try {
      return await (this.prisma as any).maintenanceWindow.findMany({
        include: {
          service: {
            select: {
              id: true,
              name: true,
            },
          },
          updates: {
            orderBy: { createdAt: 'desc' },
            take: 5, // Latest 5 updates
          },
        },
        orderBy: { startsAt: 'desc' },
        take: 100,
      });
    } catch (error) {
      console.error('Error fetching maintenance windows:', error);
      // If updates table doesn't exist yet, try without it
      try {
        return await (this.prisma as any).maintenanceWindow.findMany({
          include: {
            service: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { startsAt: 'desc' },
          take: 100,
        });
      } catch (fallbackError) {
        console.error('Error fetching maintenance windows (fallback):', fallbackError);
        throw error; // Throw original error
      }
    }
  }

  async createIncident(serviceId: string, dto: CreateIncidentDto) {
    // Verify service exists
    const service = await this.findOne(serviceId);

    const incident = await (this.prisma as any).incident.create({
      data: {
        serviceId,
        title: dto.title,
        description: dto.description,
        status: dto.status || 'investigating',
      },
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        updates: true,
      },
    });

    // Send webhook notification
    await this.webhookService.sendIncidentWebhook(incident, service);

    // Place calls to incident contacts
    await this.callService.placeIncidentCall(incident, service);

    return incident;
  }

  async updateIncident(id: string, dto: UpdateIncidentDto) {
    await this.getIncident(id);

    const updateData: any = {};
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.status !== undefined) {
      updateData.status = dto.status;
      // If status is being set to resolved, set resolvedAt timestamp
      if (dto.status === 'resolved') {
        updateData.resolvedAt = new Date();
      } else {
        // If status is changed from resolved to something else, clear resolvedAt
        const currentIncident = await this.getIncident(id);
        if (currentIncident.status === 'resolved') {
          updateData.resolvedAt = null;
        }
      }
    }

    return (this.prisma as any).incident.update({
      where: { id },
      data: updateData,
      include: {
        service: {
          select: {
            id: true,
            name: true,
          },
        },
        updates: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async addIncidentUpdate(incidentId: string, dto: AddIncidentUpdateDto) {
    await this.getIncident(incidentId);

    return (this.prisma as any).incidentUpdate.create({
      data: {
        incidentId,
        message: dto.message,
      },
    });
  }

  async getIncidentTwiML(incidentId: string): Promise<string> {
    const incident = await this.getIncident(incidentId);
    const service = await this.findOne(incident.serviceId);

    // Build the call message
    const statusText = incident.status === 'down' ? 'down' : 'degraded';
    const message = `Hello, this is an automated alert from your monitoring system. An incident has been detected for ${service.name}. ${incident.title}. ${incident.description || 'Please check the dashboard for more details.'} Thank you.`;

    // Escape XML special characters
    const escapeXml = (text: string): string => {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    };

    // Generate TwiML XML
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-US">${escapeXml(message)}</Say>
</Response>`;

    return twiml;
  }
}

