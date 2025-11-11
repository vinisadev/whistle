import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';
import { WebhookService } from './webhook.service';
import { CallService } from './call.service';

@Injectable()
export class ServiceSchedulerService {
  private readonly logger = new Logger(ServiceSchedulerService.name);
  private checkingServices = new Set<string>(); // Track services being checked to avoid duplicates

  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
    private webhookService: WebhookService,
    private callService: CallService,
  ) {}

  // Run every minute to check which services need to be checked
  @Cron(CronExpression.EVERY_MINUTE)
  async checkServices() {
    try {
      const activeServices = await this.prisma.service.findMany({
        where: { isActive: true },
      });

      const now = new Date();
      const checkPromises: Promise<void>[] = [];

      for (const service of activeServices) {
        // Check if service is already being checked
        if (this.checkingServices.has(service.id)) {
          continue;
        }

        // Get the last status check for this service
        const lastCheck = await this.prisma.statusCheck.findFirst({
          where: { serviceId: service.id },
          orderBy: { checkedAt: 'desc' },
        });

        // Calculate if it's time to check this service
        const shouldCheck = this.shouldCheckService(service, lastCheck, now);

        if (shouldCheck) {
          this.checkingServices.add(service.id);
          checkPromises.push(
            this.performServiceCheck(service).finally(() => {
              this.checkingServices.delete(service.id);
            }),
          );
        }
      }

      // Execute all checks in parallel
      await Promise.allSettled(checkPromises);

      if (checkPromises.length > 0) {
        this.logger.log(`Checked ${checkPromises.length} service(s)`);
      }
    } catch (error) {
      this.logger.error('Error in service scheduler:', error);
    }
  }

  private shouldCheckService(
    service: any,
    lastCheck: any,
    now: Date,
  ): boolean {
    if (!lastCheck) {
      // No previous check, check immediately
      return true;
    }

    const lastCheckTime = new Date(lastCheck.checkedAt).getTime();
    const nowTime = now.getTime();
    const intervalMs = service.checkInterval * 1000; // Convert seconds to milliseconds
    const timeSinceLastCheck = nowTime - lastCheckTime;

    // Check if enough time has passed since last check
    return timeSinceLastCheck >= intervalMs;
  }

  private async performServiceCheck(service: any): Promise<void> {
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
            status =
              responseTime < service.timeout * 0.8
                ? 'operational'
                : 'degraded';
          } else {
            status = 'down';
            errorMessage = `Expected status ${service.expectedStatus}, got ${response.status}`;
          }
        } else {
          // Default: 2xx is operational, 3xx/4xx is degraded, 5xx is down
          if (response.status >= 200 && response.status < 300) {
            status =
              responseTime < service.timeout * 0.8
                ? 'operational'
                : 'degraded';
          } else if (response.status >= 300 && response.status < 500) {
            status = 'degraded';
            errorMessage = `HTTP ${response.status}`;
          } else {
            status = 'down';
            errorMessage = `HTTP ${response.status}`;
          }
        }

        // Save status check
        const statusCheck = await this.prisma.statusCheck.create({
          data: {
            serviceId: service.id,
            status,
            responseTime,
            statusCode,
            errorMessage,
          },
        });

        // Check if we need to create an incident
        if (status === 'down' || status === 'degraded') {
          await this.checkAndCreateIncident(service, statusCheck, status);
        }

        this.logger.debug(
          `Service ${service.name} (${service.id}): ${status} - ${responseTime}ms`,
        );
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

      const statusCheck = await this.prisma.statusCheck.create({
        data: {
          serviceId: service.id,
          status,
          responseTime,
          statusCode,
          errorMessage,
        },
      });

      // Check if we need to create an incident
      if (status === 'down' || status === 'degraded') {
        await this.checkAndCreateIncident(service, statusCheck, status);
      }

      this.logger.warn(
        `Service ${service.name} (${service.id}): ${status} - ${errorMessage}`,
      );
    }
  }

  private async checkAndCreateIncident(service: any, currentCheck: any, currentStatus: 'down' | 'degraded'): Promise<void> {
    try {
      // Get incident threshold from global settings
      const settings = await (this.prisma as any).globalSetting.findUnique({
        where: { id: 'global' },
        select: { incidentThresholdMinutes: true },
      });

      const thresholdMinutes = settings?.incidentThresholdMinutes || 5;
      const thresholdMs = thresholdMinutes * 60 * 1000;

      // Check if there's already an open incident for this service
      const existingIncident = await (this.prisma as any).incident.findFirst({
        where: {
          serviceId: service.id,
          status: {
            in: ['investigating', 'identified', 'monitoring'],
          },
        },
        orderBy: { startedAt: 'desc' },
      });

      // If there's already an open incident, don't create another one
      if (existingIncident) {
        this.logger.debug(`Skipping incident creation for service ${service.id}: open incident already exists (${existingIncident.id})`);
        return;
      }

      // Check for recently resolved incidents to avoid creating a new one immediately after resolution
      // Only create a new incident if the service has been down for the threshold again
      const recentlyResolvedIncident = await (this.prisma as any).incident.findFirst({
        where: {
          serviceId: service.id,
          status: 'resolved',
        },
        orderBy: { resolvedAt: 'desc' },
      });

      // If there's a recently resolved incident (within the last threshold period), 
      // we need to ensure the service has been down for the full threshold again
      if (recentlyResolvedIncident && recentlyResolvedIncident.resolvedAt) {
        const resolvedAt = new Date(recentlyResolvedIncident.resolvedAt).getTime();
        const timeSinceResolution = new Date(currentCheck.checkedAt).getTime() - resolvedAt;
        
        // If the incident was resolved very recently (within threshold), 
        // we should check if the service has been down for the full threshold since resolution
        if (timeSinceResolution < thresholdMs) {
          // Get checks since the incident was resolved
          const checksSinceResolution = await this.prisma.statusCheck.findMany({
            where: {
              serviceId: service.id,
              checkedAt: {
                gte: new Date(resolvedAt),
              },
            },
            orderBy: { checkedAt: 'asc' },
          });

          // Check if ALL checks since resolution are down/degraded
          const allProblemChecks = checksSinceResolution.every(
            (check: any) => check.status === 'down' || check.status === 'degraded'
          );

          if (!allProblemChecks || checksSinceResolution.length === 0) {
            this.logger.debug(`Skipping incident creation for service ${service.id}: recently resolved incident, service not continuously down since resolution`);
            return;
          }

          // If all checks since resolution are problems, check if enough time has passed
          const firstCheckAfterResolution = checksSinceResolution[0];
          const timeSinceFirstProblemAfterResolution = 
            new Date(currentCheck.checkedAt).getTime() - new Date(firstCheckAfterResolution.checkedAt).getTime();

          if (timeSinceFirstProblemAfterResolution < thresholdMs) {
            this.logger.debug(`Skipping incident creation for service ${service.id}: not enough time has passed since resolution (${Math.round(timeSinceFirstProblemAfterResolution / 60000)} minutes)`);
            return;
          }
        }
      }

      // Get recent status checks (last 100) to find consecutive down/degraded checks
      const recentChecks = await this.prisma.statusCheck.findMany({
        where: {
          serviceId: service.id,
        },
        orderBy: { checkedAt: 'desc' },
        take: 100,
      });

      if (recentChecks.length === 0) {
        return;
      }

      // Find the first consecutive down/degraded check (working backwards from current)
      // We need to find the oldest check in a consecutive sequence of down/degraded statuses
      let firstProblemCheck: any = null;
      let consecutiveCount = 0;
      
      for (let i = 0; i < recentChecks.length; i++) {
        const check = recentChecks[i];
        if (check.status === 'down' || check.status === 'degraded') {
          // Keep updating firstProblemCheck to the oldest one in the sequence
          firstProblemCheck = check;
          consecutiveCount++;
        } else {
          // If we hit an operational check, stop looking
          break;
        }
      }

      if (!firstProblemCheck || consecutiveCount === 0) {
        return;
      }

      // Calculate time since first consecutive problem check
      const timeSinceFirstProblem = new Date(currentCheck.checkedAt).getTime() - new Date(firstProblemCheck.checkedAt).getTime();

      // Check if threshold has been exceeded
      if (timeSinceFirstProblem >= thresholdMs) {
        // Double-check that no incident was created in the last minute (race condition protection)
        const veryRecentIncident = await (this.prisma as any).incident.findFirst({
          where: {
            serviceId: service.id,
            createdAt: {
              gte: new Date(Date.now() - 60000), // Last 60 seconds
            },
          },
          orderBy: { createdAt: 'desc' },
        });

        if (veryRecentIncident) {
          this.logger.debug(`Skipping incident creation for service ${service.id}: incident was created very recently (${veryRecentIncident.id})`);
          return;
        }

        const statusText = currentStatus === 'down' ? 'down' : 'degraded';
        const minutesDown = Math.round(timeSinceFirstProblem / 60000);
        
        const incident = await (this.prisma as any).incident.create({
          data: {
            serviceId: service.id,
            title: `${service.name} is ${statusText}`,
            description: `Service has been ${statusText} for ${minutesDown} minutes. ${currentCheck.errorMessage || 'Service experiencing issues'}`,
            status: 'investigating',
          },
          include: {
            service: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        this.logger.warn(`Created incident for service ${service.name} (${statusText}): ${incident.id}`);

        // Send webhook notification
        await this.webhookService.sendIncidentWebhook(incident, service);

        // Place calls to incident contacts
        await this.callService.placeIncidentCall(incident, service);
      } else {
        this.logger.debug(`Service ${service.id} has been ${currentStatus} for ${Math.round(timeSinceFirstProblem / 60000)} minutes, threshold is ${thresholdMinutes} minutes`);
      }
    } catch (error) {
      this.logger.error(`Error checking/creating incident for service ${service.id}:`, error);
      // Don't throw - incident creation failures shouldn't break service checks
    }
  }
}

