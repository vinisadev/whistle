'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

type SimpleUser = { id: string; name: string; email: string; mobile?: string };

export default function SettingsPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<SimpleUser[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    const load = async () => {
      try {
        setLoading(true);
        const [allUsers, contacts] = await Promise.all([
          apiClient.listUsers(),
          apiClient.getIncidentContacts(),
        ]);
        setUsers(allUsers);
        setSelectedIds(contacts.map((u: SimpleUser) => u.id));
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated, router]);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const onSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiClient.setIncidentContacts(selectedIds);
      setSuccess('Settings saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-black dark:text-zinc-50">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-black dark:text-zinc-50">
                Settings
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-zinc-50 border border-zinc-300 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0 space-y-6">
          <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50 mb-4">
              Incident Contacts
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              Select who should be contacted when an incident occurs.
            </p>

            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {success && <p className="text-sm text-green-600 dark:text-green-400">{success}</p>}

            <div className="max-h-96 overflow-auto border border-zinc-200 dark:border-zinc-800 rounded-md divide-y divide-zinc-200 dark:divide-zinc-800">
              {users.map((u) => (
                <label key={u.id} className="flex items-center gap-3 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(u.id)}
                    onChange={() => toggle(u.id)}
                    className="h-4 w-4"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-black dark:text-zinc-50">
                      {u.name}
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">
                      {u.email}{u.mobile ? ` • ${u.mobile}` : ''}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex justify-end mt-4">
              <button
                onClick={onSave}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


