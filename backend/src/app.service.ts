import { Injectable } from '@nestjs/common';

export interface ServiceStatus {
  id: string;
  name: string;
  status: 'operational' | 'degraded' | 'down' | 'maintenance';
  uptime: number;
  lastChecked: string;
  responseTime?: number;
}

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  async getStatus(): Promise<{
    overall: 'operational' | 'degraded' | 'down';
    services: ServiceStatus[];
    updatedAt: string;
  }> {
    // TODO: Replace with actual service monitoring logic
    // This is a placeholder that can be extended with real monitoring
    const services: ServiceStatus[] = [
      {
        id: 'api',
        name: 'API Service',
        status: 'operational',
        uptime: 99.9,
        lastChecked: new Date().toISOString(),
        responseTime: 120,
      },
      {
        id: 'database',
        name: 'Database',
        status: 'operational',
        uptime: 99.95,
        lastChecked: new Date().toISOString(),
        responseTime: 45,
      },
      {
        id: 'cache',
        name: 'Cache Service',
        status: 'operational',
        uptime: 99.8,
        lastChecked: new Date().toISOString(),
        responseTime: 15,
      },
    ];

    const overallStatus = services.every((s) => s.status === 'operational')
      ? 'operational'
      : services.some((s) => s.status === 'degraded')
        ? 'degraded'
        : 'down';

    return {
      overall: overallStatus,
      services,
      updatedAt: new Date().toISOString(),
    };
  }
}
