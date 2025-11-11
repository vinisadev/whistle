'use client';

import { useState, FormEvent, useEffect } from 'react';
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

interface IncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  incident: Incident | null;
}

export default function IncidentModal({
  isOpen,
  onClose,
  onSuccess,
  incident,
}: IncidentModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'investigating',
  });
  const [updateMessage, setUpdateMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [incidentData, setIncidentData] = useState<Incident | null>(null);

  useEffect(() => {
    if (isOpen && incident) {
      // Fetch latest incident data to get updates
      apiClient.getIncident(incident.id)
        .then((data) => {
          setIncidentData(data);
          setFormData({
            title: data.title,
            description: data.description || '',
            status: data.status,
          });
          setUpdateMessage('');
        })
        .catch((err) => {
          console.error('Failed to fetch incident:', err);
          setIncidentData(incident);
          setFormData({
            title: incident.title,
            description: incident.description || '',
            status: incident.status,
          });
          setUpdateMessage('');
        });
    }
  }, [isOpen, incident]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!incident) return;

    setError(null);
    setLoading(true);

    try {
      // Update incident if any fields changed
      const hasChanges = 
        formData.title !== incidentData?.title ||
        formData.description !== (incidentData?.description || '') ||
        formData.status !== incidentData?.status;

      if (hasChanges) {
        await apiClient.updateIncident(incident.id, {
          title: formData.title,
          description: formData.description || undefined,
          status: formData.status,
        });
      }

      // Add update if message provided
      if (updateMessage.trim()) {
        await apiClient.addIncidentUpdate(incident.id, updateMessage.trim());
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update incident');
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

  if (!isOpen || !incident) return null;

  const displayIncident = incidentData || incident;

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
              Update Incident
            </h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Service: {displayIncident.service.name}
            </p>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {error && (
                <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4">
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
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
                  placeholder="e.g., Service Outage"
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
                  placeholder="Optional description of the incident"
                />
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
                  <option value="investigating">Investigating</option>
                  <option value="identified">Identified</option>
                  <option value="monitoring">Monitoring</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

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
                  placeholder="Optional update message to add to this incident"
                />
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Leave empty if you don't want to add an update
                </p>
              </div>

              {displayIncident.updates && displayIncident.updates.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                    Update History
                  </label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {displayIncident.updates.map((update) => (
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

              <div className="text-xs text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200 dark:border-zinc-700">
                <div>Started: {new Date(displayIncident.startedAt).toLocaleString()}</div>
                {displayIncident.resolvedAt && (
                  <div>Resolved: {new Date(displayIncident.resolvedAt).toLocaleString()}</div>
                )}
              </div>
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
                {loading ? 'Saving...' : 'Update Incident'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

