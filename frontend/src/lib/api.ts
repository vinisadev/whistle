const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  password: string;
  mobile: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    name: string;
    email: string;
    mobile?: string;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  mobile?: string;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An error occurred' }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('access_token');
  }

  async login(credentials: LoginDto): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return response;
  }

  async register(data: RegisterDto): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response;
  }

  async getProfile(): Promise<User> {
    return this.request<User>('/auth/profile');
  }

  async updateProfile(data: { name: string; mobile: string }): Promise<User> {
    return this.request<User>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
    }
  }

  setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', token);
    }
  }

  setUser(user: User): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
  }

  getUser(): User | null {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null;
  }

  // Settings API
  async listUsers(): Promise<Array<{ id: string; name: string; email: string; mobile?: string }>> {
    return this.request('/settings/users');
  }

  async getIncidentContacts(): Promise<Array<{ id: string; name: string; email: string; mobile?: string }>> {
    return this.request('/settings/incident-contacts');
  }

  async setIncidentContacts(contactIds: string[]): Promise<any> {
    return this.request('/settings/incident-contacts', {
      method: 'PATCH',
      body: JSON.stringify({ contactIds }),
    });
  }

  async getTwilioSettings(): Promise<{ twilioAccountSid: string | null; twilioAuthToken: string | null; twilioFromNumber: string | null; callThresholdMinutes: number; incidentThresholdMinutes: number }> {
    return this.request('/settings/twilio');
  }

  async updateTwilioSettings(data: { twilioAccountSid?: string | null; twilioEncryptedAuthToken?: string | null; twilioFromNumber?: string | null; callThresholdMinutes?: number; incidentThresholdMinutes?: number }): Promise<any> {
    return this.request('/settings/twilio', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async validateTwilioCredentials(data: { twilioAccountSid: string; twilioAuthToken: string }): Promise<{ valid: boolean; numbers: Array<{ sid: string; phoneNumber: string; friendlyName?: string }> }> {
    return this.request('/settings/twilio/validate', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getWebhookSettings(): Promise<{ webhookType: string | null; webhookUrl: string | null; webhookEnabled: boolean }> {
    return this.request('/settings/webhook');
  }

  async updateWebhookSettings(data: { webhookType?: string | null; webhookUrl?: string | null; webhookEnabled?: boolean }): Promise<any> {
    return this.request('/settings/webhook', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async sendWebhookTest(): Promise<{ ok: true }> {
    return this.request('/settings/webhook/test', {
      method: 'POST',
    });
  }

  // Services API
  async getServices(): Promise<any[]> {
    return this.request<any[]>('/services');
  }

  async getServiceStatus(): Promise<{
    overall: 'operational' | 'degraded' | 'down';
    services: any[];
    updatedAt: string;
  }> {
    return this.request('/services/status');
  }

  async createService(data: {
    name: string;
    url: string;
    type: string;
    checkInterval?: number;
    timeout?: number;
    expectedStatus?: number;
    isActive?: boolean;
  }): Promise<any> {
    return this.request('/services', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateService(id: string, data: Partial<any>): Promise<any> {
    return this.request(`/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteService(id: string): Promise<any> {
    return this.request(`/services/${id}`, {
      method: 'DELETE',
    });
  }

  async checkService(id: string): Promise<any> {
    return this.request(`/services/${id}/check`, {
      method: 'POST',
    });
  }

  // Setup API
  async hasUsers(): Promise<{ hasUsers: boolean }> {
    return this.request<{ hasUsers: boolean }>('/auth/has-users');
  }

  // Maintenance Windows API
  async getAllMaintenanceWindows(): Promise<any[]> {
    return this.request<any[]>('/services/maintenance');
  }

  async getMaintenanceWindows(serviceId: string): Promise<any[]> {
    return this.request<any[]>(`/services/${serviceId}/maintenance`);
  }

  async getMaintenanceWindow(windowId: string): Promise<any> {
    return this.request<any>(`/services/maintenance/${windowId}`);
  }

  async createMaintenanceWindow(serviceId: string, data: {
    title: string;
    description?: string;
    startsAt: string;
    endsAt?: string;
    status?: string;
  }): Promise<any> {
    return this.request(`/services/${serviceId}/maintenance`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateMaintenanceWindow(windowId: string, data: {
    title?: string;
    description?: string;
    startsAt?: string;
    endsAt?: string;
    status?: string;
  }): Promise<any> {
    return this.request(`/services/maintenance/${windowId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteMaintenanceWindow(windowId: string): Promise<any> {
    return this.request(`/services/maintenance/${windowId}`, {
      method: 'DELETE',
    });
  }

  async addMaintenanceUpdate(windowId: string, message: string): Promise<any> {
    return this.request(`/services/maintenance/${windowId}/updates`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }

  // Incidents API
  async getAllIncidents(): Promise<any[]> {
    return this.request<any[]>('/services/incidents');
  }

  async getIncident(incidentId: string): Promise<any> {
    return this.request<any>(`/services/incidents/${incidentId}`);
  }

  async createIncident(serviceId: string, data: {
    title: string;
    description?: string;
    status?: string;
  }): Promise<any> {
    return this.request(`/services/${serviceId}/incidents`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateIncident(incidentId: string, data: {
    title?: string;
    description?: string;
    status?: string;
  }): Promise<any> {
    return this.request(`/services/incidents/${incidentId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async addIncidentUpdate(incidentId: string, message: string): Promise<any> {
    return this.request(`/services/incidents/${incidentId}/updates`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);

