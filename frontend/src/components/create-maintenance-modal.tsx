'use client';

import { useState, FormEvent, useEffect } from 'react';
import { apiClient } from '@/lib/api';

interface MaintenanceWindow {
  id: string;
  title: string;
  description?: string;
  status: string;
  startsAt: string;
  endsAt?: string;
  serviceId: string;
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

interface CreateMaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  maintenanceWindow?: MaintenanceWindow | null;
}

export default function CreateMaintenanceModal({
  isOpen,
  onClose,
  onSuccess,
  maintenanceWindow,
}: CreateMaintenanceModalProps) {
  const [services, setServices] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    serviceId: '',
    title: '',
    description: '',
    startsAt: '',
    endsAt: '',
    status: 'scheduled',
  });
  const [updateMessage, setUpdateMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingServices, setLoadingServices] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchServices();
      if (maintenanceWindow) {
        setFormData({
          serviceId: maintenanceWindow.serviceId || maintenanceWindow.service?.id || '',
          title: maintenanceWindow.title,
          description: maintenanceWindow.description || '',
          startsAt: maintenanceWindow.startsAt ? new Date(maintenanceWindow.startsAt).toISOString().slice(0, 16) : '',
          endsAt: maintenanceWindow.endsAt ? new Date(maintenanceWindow.endsAt).toISOString().slice(0, 16) : '',
          status: maintenanceWindow.status,
        });
        setUpdateMessage('');
      } else {
        setFormData({
          serviceId: '',
          title: '',
          description: '',
          startsAt: '',
          endsAt: '',
          status: 'scheduled',
        });
        setUpdateMessage('');
      }
    }
  }, [isOpen, maintenanceWindow]);

  const fetchServices = async () => {
    try {
      setLoadingServices(true);
      const data = await apiClient.getServices();
      setServices(data);
    } catch (err) {
      console.error('Failed to fetch services:', err);
    } finally {
      setLoadingServices(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (maintenanceWindow) {
        // Update existing maintenance window
        await apiClient.updateMaintenanceWindow(maintenanceWindow.id, {
          title: formData.title,
          description: formData.description || undefined,
          startsAt: new Date(formData.startsAt).toISOString(),
          endsAt: formData.endsAt ? new Date(formData.endsAt).toISOString() : undefined,
          status: formData.status,
        });

        // Add update if message provided
        if (updateMessage.trim()) {
          await apiClient.addMaintenanceUpdate(maintenanceWindow.id, updateMessage.trim());
        }
      } else {
        // Create new maintenance window
        await apiClient.createMaintenanceWindow(formData.serviceId, {
          title: formData.title,
          description: formData.description || undefined,
          startsAt: new Date(formData.startsAt).toISOString(),
          endsAt: formData.endsAt ? new Date(formData.endsAt).toISOString() : undefined,
          status: formData.status,
        });
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save maintenance window');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className="relative w-full max-w-2xl transform overflow-hidden rounded-lg bg-white dark:bg-zinc-900 shadow-xl transition-all"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <h3 className="text-lg font-semibold text-black dark:text-zinc-50">
              {maintenanceWindow ? 'Edit Maintenance Window' : 'Schedule Maintenance Window'}
            </h3>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {error && (
                <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4">
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                </div>
              )}

              {!maintenanceWindow && (
                <div>
                  <label htmlFor="serviceId" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Service *
                  </label>
                  {loadingServices ? (
                    <div className="mt-1 text-sm text-zinc-500">Loading services...</div>
                  ) : (
                    <select
                      id="serviceId"
                      name="serviceId"
                      required
                      value={formData.serviceId}
                      onChange={handleChange}
                      className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                    >
                      <option value="">Select a service</option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="title" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Title *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                  placeholder="e.g., Database Maintenance"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  value={formData.description}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                  placeholder="Optional description of the maintenance"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="startsAt" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Start Time *
                  </label>
                  <input
                    type="datetime-local"
                    id="startsAt"
                    name="startsAt"
                    required
                    value={formData.startsAt}
                    onChange={handleChange}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                  />
                </div>

                <div>
                  <label htmlFor="endsAt" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    End Time
                  </label>
                  <input
                    type="datetime-local"
                    id="endsAt"
                    name="endsAt"
                    value={formData.endsAt}
                    onChange={handleChange}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="canceled">Canceled</option>
                </select>
              </div>

              {maintenanceWindow && (
                <div>
                  <label htmlFor="updateMessage" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Add Update
                  </label>
                  <textarea
                    id="updateMessage"
                    name="updateMessage"
                    rows={3}
                    value={updateMessage}
                    onChange={(e) => setUpdateMessage(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-black dark:text-zinc-50 focus:border-black dark:focus:border-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-zinc-400"
                    placeholder="Optional update message to add to this maintenance window"
                  />
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Leave empty if you don't want to add an update
                  </p>
                </div>
              )}

              {maintenanceWindow && maintenanceWindow.updates && maintenanceWindow.updates.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Previous Updates
                  </label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {maintenanceWindow.updates.map((update) => (
                      <div
                        key={update.id}
                        className="rounded-md bg-zinc-50 dark:bg-zinc-800 p-3 text-sm"
                      >
                        <div className="text-zinc-600 dark:text-zinc-400 text-xs mb-1">
                          {new Date(update.createdAt).toLocaleString()}
                        </div>
                        <div className="text-black dark:text-zinc-50">{update.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black dark:focus:ring-zinc-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Saving...' : maintenanceWindow ? 'Update' : 'Create'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

