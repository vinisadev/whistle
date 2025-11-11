'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import CreateMaintenanceModal from '@/components/create-maintenance-modal';

interface MaintenanceWindow {
  id: string;
  title: string;
  description?: string;
  status: string;
  startsAt: string;
  endsAt?: string;
  createdAt: string;
  serviceId: string;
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

export default function MaintenancePage() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [windows, setWindows] = useState<MaintenanceWindow[]>([]);
  const [loadingWindows, setLoadingWindows] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedWindow, setSelectedWindow] = useState<MaintenanceWindow | null>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  const fetchWindows = async () => {
    try {
      setLoadingWindows(true);
      setError(null);
      const data = await apiClient.getAllMaintenanceWindows();
      console.log('Fetched maintenance windows:', data);
      setWindows(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch maintenance windows';
      console.error('Failed to fetch maintenance windows:', err);
      setError(errorMessage);
      setWindows([]);
    } finally {
      setLoadingWindows(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchWindows();
    }
  }, [isAuthenticated]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
      case 'canceled':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      default:
        return 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this maintenance window?')) {
      return;
    }
    try {
      await apiClient.deleteMaintenanceWindow(id);
      fetchWindows();
    } catch (err) {
      alert('Failed to delete maintenance window');
      console.error(err);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await apiClient.updateMaintenanceWindow(id, { status: newStatus });
      fetchWindows();
    } catch (err) {
      alert('Failed to update maintenance window status');
      console.error(err);
    }
  };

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
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="text-xl font-semibold text-black dark:text-zinc-50 hover:opacity-80"
              >
                Dashboard
              </Link>
              <span className="text-zinc-400">/</span>
              <span className="text-xl font-semibold text-black dark:text-zinc-50">
                Maintenance Windows
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => {
                  setSelectedWindow(null);
                  setIsModalOpen(true);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                + Schedule Maintenance
              </button>
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Back to Dashboard
              </Link>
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
        <div className="px-4 py-6 sm:px-0">
          <div className="rounded-lg bg-white dark:bg-zinc-900 shadow">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50">
                Maintenance Windows
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Schedule and manage maintenance windows for your services
              </p>
            </div>

            {error && (
              <div className="p-6 rounded-md bg-red-50 dark:bg-red-900/20">
                <p className="text-sm text-red-800 dark:text-red-200">
                  Error: {error}
                </p>
              </div>
            )}
            {loadingWindows ? (
              <div className="p-6 text-center text-zinc-600 dark:text-zinc-400">
                Loading...
              </div>
            ) : windows.length === 0 ? (
              <div className="p-6 text-center text-zinc-600 dark:text-zinc-400">
                {error ? 'Failed to load maintenance windows.' : 'No maintenance windows scheduled. Click "Schedule Maintenance" to create one.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Service
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Start Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        End Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Updates
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-zinc-900 divide-y divide-zinc-200 dark:divide-zinc-800">
                    {windows.map((window) => (
                      <tr key={window.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-black dark:text-zinc-50">
                          {window.service.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-black dark:text-zinc-50">
                            {window.title}
                          </div>
                          {window.description && (
                            <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                              {window.description}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <select
                            value={window.status}
                            onChange={(e) => handleStatusChange(window.id, e.target.value)}
                            className={`text-xs font-medium px-2 py-1 rounded ${getStatusColor(window.status)} border-0`}
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="canceled">Canceled</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                          {new Date(window.startsAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                          {window.endsAt ? new Date(window.endsAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                          {window.updates?.length || 0}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          <button
                            onClick={() => {
                              setSelectedWindow(window);
                              setIsModalOpen(true);
                            }}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                          >
                            View/Edit
                          </button>
                          <button
                            onClick={() => handleDelete(window.id)}
                            className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      <CreateMaintenanceModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedWindow(null);
        }}
        onSuccess={() => {
          fetchWindows();
          setIsModalOpen(false);
          setSelectedWindow(null);
        }}
        maintenanceWindow={selectedWindow || undefined}
      />
    </div>
  );
}

