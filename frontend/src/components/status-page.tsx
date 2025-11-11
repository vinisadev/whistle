'use client';

import { useEffect, useState } from 'react';
import { getStatus, getAllIncidents, type StatusResponse, type ServiceStatus, type Service, type Incident } from '@/lib/status-api';
import { useAuth } from '@/contexts/auth-context';
import Link from 'next/link';

function StatusIndicator({ status }: { status: ServiceStatus | 'operational' | 'degraded' | 'down' }) {
  const statusConfig = {
    operational: {
      color: 'bg-green-500',
      text: 'Operational',
      textColor: 'text-green-600 dark:text-green-400',
    },
    degraded: {
      color: 'bg-yellow-500',
      text: 'Degraded',
      textColor: 'text-yellow-600 dark:text-yellow-400',
    },
    down: {
      color: 'bg-red-500',
      text: 'Down',
      textColor: 'text-red-600 dark:text-red-400',
    },
    maintenance: {
      color: 'bg-blue-500',
      text: 'Maintenance',
      textColor: 'text-blue-600 dark:text-blue-400',
    },
  };

  const config = statusConfig[status] || statusConfig.operational;

  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded-full ${config.color} animate-pulse`} />
      <span className={`text-sm font-medium ${config.textColor}`}>{config.text}</span>
    </div>
  );
}

function ServiceCard({ service }: { service: Service }) {
  return (
    <Link href={`/status/${service.id}`} className="block rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-black dark:text-zinc-50">{service.name}</h3>
        <StatusIndicator status={service.status} />
      </div>
      
      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Uptime</span>
          <span className="font-medium text-black dark:text-zinc-50">{service.uptime.toFixed(2)}%</span>
        </div>
        
        {service.responseTime && (
          <div className="flex justify-between text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Response Time</span>
            <span className="font-medium text-black dark:text-zinc-50">{service.responseTime}ms</span>
          </div>
        )}
        
        <div className="flex justify-between text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Last Checked</span>
          <span className="font-medium text-black dark:text-zinc-50">
            {new Date(service.lastChecked).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </Link>
  );
}

function IncidentTimeline({ incidents }: { incidents: Incident[] }) {
  const getDateKey = (date: Date) => date.toISOString().split('T')[0];

  // Group incidents by date (yyyy-mm-dd)
  const incidentsByDate = new Map<string, Incident[]>();
  incidents.forEach((incident) => {
    const dateKey = getDateKey(new Date(incident.startedAt));
    if (!incidentsByDate.has(dateKey)) {
      incidentsByDate.set(dateKey, []);
    }
    incidentsByDate.get(dateKey)!.push(incident);
  });

  // Sort dates descending (most recent first)
  const sortedDates = Array.from(incidentsByDate.keys()).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
  );

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    });
  };

  if (sortedDates.length === 0) {
    return <p className="text-sm text-zinc-600 dark:text-zinc-400">No incidents reported.</p>;
  }

  return (
    <div className="space-y-6">
      {sortedDates.map((dateKey, index) => {
        const date = new Date(dateKey);
        const dayIncidents = incidentsByDate.get(dateKey)!;
        return (
          <div key={dateKey}>
            <h3 className="text-lg font-semibold text-black dark:text-zinc-50 mb-3">
              {formatDate(date)}
            </h3>
            <div className="space-y-4 mb-4">
              {dayIncidents.map((incident) => (
                <Link
                  key={incident.id}
                  href={`/status/${incident.serviceId}`}
                  className="block hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <div className="mb-2">
                    <h4 className="text-base font-semibold text-amber-600 dark:text-amber-400 mb-1">
                      {incident.title}
                    </h4>
                    {incident.status && (
                      <p className="text-sm font-bold text-black dark:text-zinc-50 mb-1">
                        {incident.status.charAt(0).toUpperCase() + incident.status.slice(1)}
                      </p>
                    )}
                    {incident.description && (
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-1">
                        - {incident.description}
                      </p>
                    )}
                    <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
                      {formatTime(incident.startedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            {index < sortedDates.length - 1 && (
              <div className="border-t border-zinc-200 dark:border-zinc-800 mt-4" />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function StatusPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusData, incidentsData] = await Promise.all([
          getStatus(),
          getAllIncidents(),
        ]);
        setStatus(statusData);
        setIncidents(incidentsData);
        setError(null);
      } catch (err) {
        setError('Failed to load status information');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-black dark:border-zinc-50 border-r-transparent"></div>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">Loading status...</p>
        </div>
      </div>
    );
  }

  if (error || !status) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black px-4">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-black dark:text-zinc-50 mb-2">Unable to load status</h2>
          <p className="text-zinc-600 dark:text-zinc-400">{error || 'An error occurred'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-zinc-50">Service Status</h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Last updated: {new Date(status.updatedAt).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Overall Status Banner */}
        <div className="mb-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-2">
                {status.overall === 'operational'
                  ? 'All Systems Operational'
                  : status.overall === 'degraded'
                    ? 'Some Services Degraded'
                    : 'Service Outage'}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {status.overall === 'operational'
                  ? 'All services are running normally'
                  : status.overall === 'degraded'
                    ? 'Some services are experiencing issues'
                    : 'One or more services are currently down'}
              </p>
            </div>
            <StatusIndicator status={status.overall} />
          </div>
        </div>

        {/* Services Grid */}
        <div className="mb-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-black dark:text-zinc-50 mb-2">Services</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Click on any service card to view detailed status information, uptime history, and incident reports.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {status.services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>

        {/* Past Incidents Timeline */}
        <div className="mb-12">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-black dark:text-zinc-50 mb-2">Past Incidents</h2>
          </div>
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <IncidentTimeline incidents={incidents} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
            Status page updates automatically every 30 seconds
          </p>
        </div>
      </main>
    </div>
  );
}

