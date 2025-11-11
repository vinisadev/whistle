'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  getServiceById,
  getServiceChecks,
  getServiceIncidents,
  getServiceMaintenance,
  type ServiceStatus,
} from '@/lib/status-api';

export function StatusIndicator({ status }: { status: ServiceStatus | 'operational' | 'degraded' | 'down' | 'maintenance' | undefined }) {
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

  if (!status) {
    return (
      <div className="flex items-center gap-2">
        <div className="h-3 w-3 rounded-full bg-zinc-400" />
        <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Unknown</span>
      </div>
    );
  }

  const config = statusConfig[status] || statusConfig.operational;

  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded-full ${config.color} animate-pulse`} />
      <span className={`text-sm font-medium ${config.textColor}`}>{config.text}</span>
    </div>
  );
}

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const serviceId = params?.id;

  const [service, setService] = useState<any>(null);
  const [checks, setChecks] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!serviceId) return;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const [svc, ch, inc, maint] = await Promise.all([
          getServiceById(serviceId),
          getServiceChecks(serviceId),
          getServiceIncidents(serviceId),
          getServiceMaintenance(serviceId),
        ]);
        setService(svc);
        setChecks(ch);
        setIncidents(inc);
        setMaintenance(maint);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load service');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [serviceId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-black dark:border-zinc-50 border-r-transparent"></div>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">Loading service...</p>
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black px-4">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-black dark:text-zinc-50 mb-2">Unable to load</h2>
          <p className="text-zinc-600 dark:text-zinc-400">{error || 'An error occurred'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-zinc-50">{service.name}</h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {service.url}
              </p>
            </div>
            <Link href="/" className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
              Back to Status
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Service Status Card */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-black dark:text-zinc-50 mb-2">
                {service.name}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {checks[0]?.status === 'operational'
                  ? 'All systems operational'
                  : checks[0]?.status === 'degraded'
                    ? 'Service experiencing issues'
                    : 'Service currently down'}
              </p>
            </div>
            <StatusIndicator status={checks[0]?.status || 'down'} />
          </div>
        </div>

        {/* Health Check Timeline - Full Width */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50 mb-2">
              Uptime over the past 90 days
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Health check history showing operational status
            </p>
          </div>
          
          {checks.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400 py-8 text-center">
              No health checks available yet.
            </p>
          ) : (
            <>
              {(() => {
                const recent = checks.slice(0, 90);
                const padded = [
                  ...recent,
                  ...Array(Math.max(0, 90 - recent.length)).fill(null),
                ].reverse(); // oldest → newest
                return (
                  <div className="flex items-end gap-[2px] h-32 mb-4 w-full">
                    {padded.map((c, idx) => {
                      if (!c) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="flex-1 h-full rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                            title="No data"
                          />
                        );
                      }
                      const barClass =
                        c.status === 'operational'
                          ? 'bg-green-500'
                          : c.status === 'degraded'
                            ? 'bg-yellow-500'
                            : 'bg-red-500';
                      return (
                        <div
                          key={c.id}
                          className={`flex-1 h-full rounded-sm transition-all hover:opacity-80 ${barClass}`}
                          title={`${new Date(c.checkedAt).toLocaleDateString()}: ${c.status}${c.responseTime ? ` (${c.responseTime}ms)` : ''}`}
                        />
                      );
                    })}
                  </div>
                );
              })()}
              
              <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <span>90 days ago</span>
                <span>Today</span>
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-2xl font-bold text-black dark:text-zinc-50">
                  {checks.filter((c) => c.status === 'operational').length > 0
                    ? (
                        (checks.filter((c) => c.status === 'operational').length / Math.min(checks.length, 90)) *
                        100
                      ).toFixed(2)
                    : '0.00'}
                  {' '}% uptime
                </p>
              </div>
            </>
          )}
        </div>

        {/* Incidents timeline */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50">Incidents</h2>
          </div>
          {incidents.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">No incidents reported.</p>
          ) : (
            <ol className="relative border-l border-zinc-200 dark:border-zinc-800">
              {incidents.map((i) => (
                <li key={i.id} className="mb-6 ml-4">
                  <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-1.5 border border-white dark:border-zinc-900"></div>
                  <time className="mb-1 text-xs font-normal leading-none text-zinc-500 dark:text-zinc-400">
                    {new Date(i.startedAt).toLocaleString()} {i.resolvedAt ? `→ ${new Date(i.resolvedAt).toLocaleString()}` : ''}
                  </time>
                  <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{i.title}</h3>
                  {i.description && <p className="text-sm text-zinc-600 dark:text-zinc-400">{i.description}</p>}
                  <span className="inline-block mt-2 text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400">{i.status}</span>
                  {i.updates && i.updates.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-700">
                      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Updates:</p>
                      <div className="space-y-2">
                        {i.updates.map((update: { id: string; message: string; createdAt: string }) => (
                          <div key={update.id} className="text-sm text-zinc-600 dark:text-zinc-400">
                            <span className="text-xs text-zinc-500 dark:text-zinc-500">
                              {new Date(update.createdAt).toLocaleString()}:
                            </span>{' '}
                            {update.message}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Maintenance timeline */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50">Maintenance</h2>
          </div>
          {maintenance.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">No maintenance windows.</p>
          ) : (
            <ol className="relative border-l border-zinc-200 dark:border-zinc-800">
              {maintenance.map((m) => (
                <li key={m.id} className="mb-6 ml-4">
                  <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-1.5 border border-white dark:border-zinc-900"></div>
                  <time className="mb-1 text-xs font-normal leading-none text-zinc-500 dark:text-zinc-400">
                    {new Date(m.startsAt).toLocaleString()} {m.endsAt ? `→ ${new Date(m.endsAt).toLocaleString()}` : ''}
                  </time>
                  <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{m.title}</h3>
                  {m.description && <p className="text-sm text-zinc-600 dark:text-zinc-400">{m.description}</p>}
                  <span className="inline-block mt-2 text-xs px-2 py-1 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400">{m.status}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </main>
    </div>
  );
}
