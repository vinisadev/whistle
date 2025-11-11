const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export type ServiceStatus = 'operational' | 'degraded' | 'down' | 'maintenance';

export interface Service {
  id: string;
  name: string;
  status: ServiceStatus;
  uptime: number;
  lastChecked: string;
  responseTime?: number;
}

export interface StatusResponse {
  overall: 'operational' | 'degraded' | 'down';
  services: Service[];
  updatedAt: string;
}

export async function getStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE_URL}/status`);
  if (!response.ok) {
    throw new Error('Failed to fetch status');
  }
  return response.json();
}

