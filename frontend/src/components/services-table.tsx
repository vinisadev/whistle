'use client';

import { useState, useEffect, forwardRef, useImperativeHandle, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import type { ServiceStatus } from '@/lib/status-api';
import CreateIncidentModal from './create-incident-modal';

interface Service {
  id: string;
  name: string;
  url: string;
  type: string;
  status?: ServiceStatus;
  uptime?: number;
  lastChecked?: string;
  responseTime?: number;
}

function StatusBadge({ status }: { status: ServiceStatus | 'operational' | 'degraded' | 'down' | 'maintenance' | undefined }) {
  if (!status) {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
        Unknown
      </span>
    );
  }

  const statusConfig = {
    operational: {
      className: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
      label: 'Operational',
    },
    degraded: {
      className: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
      label: 'Degraded',
    },
    down: {
      className: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
      label: 'Down',
    },
    maintenance: {
      className: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
      label: 'Maintenance',
    },
  };

  const config = statusConfig[status] || statusConfig.operational;

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {config.label}
    </span>
  );
}

export interface ServicesTableRef {
  refresh: () => void;
}

const ServicesTable = forwardRef<ServicesTableRef>((props, ref) => {
  const [services, setServices] = useState<Service[]>([]);
  const [statuses, setStatuses] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState<Record<string, boolean>>({});
  const [incidentModal, setIncidentModal] = useState<{ isOpen: boolean; serviceId: string; serviceName: string } | null>(null);

  const fetchData = useCallback(async (showLoading = false) => {
    try {
      if (showLoading || services.length === 0) {
        setLoading(true);
      }
      setError(null);
      
      const [servicesData, statusData] = await Promise.all([
        apiClient.getServices(),
        apiClient.getServiceStatus(),
      ]);

      setServices(servicesData);
      
      // Create a map of service statuses by ID
      const statusMap: Record<string, any> = {};
      statusData.services.forEach((service: any) => {
        statusMap[service.id] = service;
      });
      setStatuses(statusMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load services');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [services.length]);

  const handleCheck = async (serviceId: string) => {
    try {
      setChecking((prev) => ({ ...prev, [serviceId]: true }));
      await apiClient.checkService(serviceId);
      // Refresh data after check
      await fetchData();
    } catch (err) {
      console.error('Failed to check service:', err);
    } finally {
      setChecking((prev) => ({ ...prev, [serviceId]: false }));
    }
  };

  const handleDelete = async (serviceId: string, serviceName: string) => {
    if (!confirm(`Are you sure you want to delete "${serviceName}"? This action cannot be undone and will also delete all associated incidents, maintenance windows, and status checks.`)) {
      return;
    }
    try {
      await apiClient.deleteService(serviceId);
      // Refresh data after deletion
      await fetchData();
    } catch (err) {
      alert('Failed to delete service');
      console.error(err);
    }
  };

  // Expose refresh function via ref
  useImperativeHandle(ref, () => ({
    refresh: () => fetchData(true), // Show loading when manually refreshing
  }));

  // Fetch data on mount
  useEffect(() => {
    fetchData();
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchData();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading && services.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-black dark:border-zinc-50 border-r-transparent"></div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error && services.length === 0) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4">
        <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
        <button
          onClick={() => fetchData(true)}
          className="mt-2 text-sm font-medium text-red-600 dark:text-red-400 hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
        <p className="text-zinc-600 dark:text-zinc-400">No services configured yet.</p>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-500">
          Add a service to start monitoring.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
          <thead className="bg-zinc-50 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Service
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Uptime
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Response Time
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Last Checked
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-zinc-900 divide-y divide-zinc-200 dark:divide-zinc-800">
            {services.map((service) => {
              const status = statuses[service.id];
              return (
                <tr key={service.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-black dark:text-zinc-50">
                        {service.name}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-xs">
                        {service.url}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={status?.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                    {status?.uptime !== undefined ? `${status.uptime.toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                    {status?.responseTime ? `${status.responseTime}ms` : '—'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-500 dark:text-zinc-400">
                    {status?.lastChecked
                      ? new Date(status.lastChecked).toLocaleString()
                      : 'Never'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleCheck(service.id)}
                      disabled={checking[service.id]}
                      className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Check now"
                    >
                      {checking[service.id] ? (
                        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-current border-r-transparent" />
                      ) : (
                        '↻'
                      )}
                    </button>
                    <button
                      onClick={() => setIncidentModal({ isOpen: true, serviceId: service.id, serviceName: service.name })}
                      className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                      title="Create incident"
                    >
                      ⚠️
                    </button>
                    <button
                      onClick={() => handleDelete(service.id, service.name)}
                      className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                      title="Delete service"
                    >
                      🗑️
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {incidentModal && (
        <CreateIncidentModal
          isOpen={incidentModal.isOpen}
          onClose={() => setIncidentModal(null)}
          onSuccess={() => {
            setIncidentModal(null);
            fetchData();
          }}
          serviceId={incidentModal.serviceId}
          serviceName={incidentModal.serviceName}
        />
      )}
    </div>
  );
});

ServicesTable.displayName = 'ServicesTable';

export default ServicesTable;

