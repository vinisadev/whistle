'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useCallback } from 'react';
import ServicesTable, { ServicesTableRef } from '@/components/services-table';
import CreateServiceModal from '@/components/create-service-modal';
import IncidentModal from '@/components/incident-modal';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

interface Incident {
  id: string;
  title: string;
  description?: string;
  status: string;
  startedAt: string;
  resolvedAt?: string;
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

interface MaintenanceWindow {
  id: string;
  title: string;
  description?: string;
  status: string;
  startsAt: string;
  endsAt?: string;
  service: {
    id: string;
    name: string;
  };
}

export default function DashboardPage() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [maintenanceWindows, setMaintenanceWindows] = useState<MaintenanceWindow[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isIncidentModalOpen, setIsIncidentModalOpen] = useState(false);
  const refreshTableRef = useRef<ServicesTableRef>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  const fetchActiveItems = useCallback(async () => {
    try {
      setLoadingData(true);
      const [incidentsData, maintenanceData] = await Promise.all([
        apiClient.getAllIncidents().catch(() => []),
        apiClient.getAllMaintenanceWindows().catch(() => []),
      ]);

      // Filter for active incidents (not resolved)
      const activeIncidents = incidentsData.filter(
        (incident: Incident) => incident.status !== 'resolved'
      );

      // Filter for active maintenance windows (scheduled or in_progress)
      const activeMaintenance = maintenanceData.filter(
        (mw: MaintenanceWindow) => mw.status === 'scheduled' || mw.status === 'in_progress'
      );

      setIncidents(activeIncidents);
      setMaintenanceWindows(activeMaintenance);
    } catch (err) {
      console.error('Failed to fetch active items:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchActiveItems();
      // Refresh every 30 seconds
      const interval = setInterval(fetchActiveItems, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, fetchActiveItems]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-black dark:text-zinc-50">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-black dark:text-zinc-50">
                Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                + Create Service
              </button>
              <Link
                href="/dashboard/users/new"
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                + New User
              </Link>
              <Link
                href="/dashboard/profile"
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                My Profile
              </Link>
              <Link
                href="/dashboard/maintenance"
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Maintenance
              </Link>
              <Link
                href="/dashboard/settings"
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Settings
              </Link>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {user.name}
              </span>
              <button
                onClick={logout}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 space-y-6">
          {/* Services Table */}
          <div className="rounded-lg bg-white dark:bg-zinc-900 shadow">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                Services
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Monitor the status of all your services
              </p>
            </div>
            <div className="p-6">
              <ServicesTable ref={refreshTableRef} />
            </div>
          </div>

          {/* Active Incidents and Maintenance Windows */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Incidents */}
            <div className="rounded-lg bg-white dark:bg-zinc-900 shadow">
              <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
                  Active Incidents
                </h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Current incidents requiring attention
                </p>
              </div>
              <div className="p-6">
                {loadingData ? (
                  <div className="text-center py-4 text-zinc-600 dark:text-zinc-400">
                    Loading...
                  </div>
                ) : incidents.length === 0 ? (
                  <div className="text-center py-4 text-zinc-600 dark:text-zinc-400">
                    No active incidents
                  </div>
                ) : (
                  <div className="space-y-4">
                    {incidents.map((incident) => (
                      <div
                        key={incident.id}
                        className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                        onClick={() => {
                          setSelectedIncident(incident);
                          setIsIncidentModalOpen(true);
                        }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                              {incident.title}
                            </h3>
                            {incident.description && (
                              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                {incident.description}
                              </p>
                            )}
                          </div>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            incident.status === 'investigating'
                              ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
                              : incident.status === 'identified'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                          }`}>
                            {incident.status.charAt(0).toUpperCase() + incident.status.slice(1)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                          <span>{incident.service.name}</span>
                          <span>{new Date(incident.startedAt).toLocaleString()}</span>
                        </div>
                        {incident.updates && incident.updates.length > 0 && (
                          <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                            {incident.updates.length} update{incident.updates.length !== 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Active Maintenance Windows */}
            <div className="rounded-lg bg-white dark:bg-zinc-900 shadow">
              <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
                  Active Maintenance
                </h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Scheduled and in-progress maintenance windows
                </p>
              </div>
              <div className="p-6">
                {loadingData ? (
                  <div className="text-center py-4 text-zinc-600 dark:text-zinc-400">
                    Loading...
                  </div>
                ) : maintenanceWindows.length === 0 ? (
                  <div className="text-center py-4 text-zinc-600 dark:text-zinc-400">
                    No active maintenance windows
                  </div>
                ) : (
                  <div className="space-y-4">
                    {maintenanceWindows.map((window) => (
                      <div
                        key={window.id}
                        className="border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                              {window.title}
                            </h3>
                            {window.description && (
                              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                {window.description}
                              </p>
                            )}
                          </div>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            window.status === 'scheduled'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                          }`}>
                            {window.status === 'scheduled' ? 'Scheduled' : 'In Progress'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 mt-2">
                          <span>{window.service.name}</span>
                          <span>{new Date(window.startsAt).toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create Service Modal */}
      <CreateServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          // Refresh the services table immediately after service creation
          // Small delay to ensure backend has processed the request
          setTimeout(() => {
            refreshTableRef.current?.refresh();
            fetchActiveItems();
          }, 300);
        }}
      />

      {/* Incident Modal */}
      <IncidentModal
        isOpen={isIncidentModalOpen}
        onClose={() => {
          setIsIncidentModalOpen(false);
          setSelectedIncident(null);
        }}
        onSuccess={() => {
          fetchActiveItems();
          setIsIncidentModalOpen(false);
          setSelectedIncident(null);
        }}
        incident={selectedIncident}
      />
    </div>
  );
}

