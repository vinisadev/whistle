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

export async function getServiceById(id: string) {
  const response = await fetch(`${API_BASE_URL}/services/${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch service');
  }
  return response.json();
}

export async function getServiceChecks(id: string) {
  const response = await fetch(`${API_BASE_URL}/services/${id}/checks`);
  if (!response.ok) {
    throw new Error('Failed to fetch service checks');
  }
  return response.json();
}

export async function getServiceIncidents(id: string) {
  const response = await fetch(`${API_BASE_URL}/services/${id}/incidents`);
  if (!response.ok) {
    throw new Error('Failed to fetch incidents');
  }
  return response.json();
}

export async function getServiceMaintenance(id: string) {
  const response = await fetch(`${API_BASE_URL}/services/${id}/maintenance`);
  if (!response.ok) {
    throw new Error('Failed to fetch maintenance windows');
  }
  return response.json();
}

export async function getServiceStatus(id: string) {
  const response = await fetch(`${API_BASE_URL}/services/${id}/status`);
  if (!response.ok) {
    throw new Error('Failed to fetch service status');
  }
  return response.json();
}

export interface Incident {
  id: string;
  serviceId: string;
  title: string;
  description?: string;
  status: string;
  startedAt: string;
  resolvedAt?: string;
  service?: {
    id: string;
    name: string;
  };
  updates?: Array<{
    id: string;
    message: string;
    createdAt: string;
  }>;
}

export async function getAllIncidents(): Promise<Incident[]> {
  const response = await fetch(`${API_BASE_URL}/services/incidents`);
  if (!response.ok) {
    throw new Error('Failed to fetch incidents');
  }
  return response.json();
}

export interface MaintenanceWindow {
  id: string;
  title: string;
  description?: string;
  status: string;
  startsAt: string;
  endsAt?: string;
  createdAt: string;
  service: {
    id: string;
    name: string;
  };
  updates?: Array<{
    id: string;
    message: string;
    createdAt: string;
  }>;
}

export async function getAllMaintenanceWindows(): Promise<MaintenanceWindow[]> {
  const response = await fetch(`${API_BASE_URL}/services/maintenance`);
  if (!response.ok) {
    throw new Error('Failed to fetch maintenance windows');
  }
  return response.json();
}

