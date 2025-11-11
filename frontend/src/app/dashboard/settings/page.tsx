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
  const [twilioAccountSid, setTwilioAccountSid] = useState<string>('');
  const [twilioAuthToken, setTwilioAuthToken] = useState<string>(''); // used only for validation
  const [twilioFromNumber, setTwilioFromNumber] = useState<string>('');
  const [threshold, setThreshold] = useState<number>(5);
  const [incidentThreshold, setIncidentThreshold] = useState<number>(5);
  const [savingTwilio, setSavingTwilio] = useState(false);
  const [availableNumbers, setAvailableNumbers] = useState<Array<{ sid: string; phoneNumber: string; friendlyName?: string }>>([]);
  const [webhookType, setWebhookType] = useState<string>('slack');
  const [webhookUrl, setWebhookUrl] = useState<string>('');
  const [webhookEnabled, setWebhookEnabled] = useState<boolean>(false);
  const [savingWebhook, setSavingWebhook] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    const load = async () => {
      try {
        setLoading(true);
        const [allUsers, contacts, twilio, webhook] = await Promise.all([
          apiClient.listUsers(),
          apiClient.getIncidentContacts(),
          apiClient.getTwilioSettings(),
          apiClient.getWebhookSettings(),
        ]);
        setUsers(allUsers);
        setSelectedIds(contacts.map((u: SimpleUser) => u.id));
        setTwilioAccountSid(twilio.twilioAccountSid || '');
        setTwilioFromNumber(twilio.twilioFromNumber || '');
        setThreshold(twilio.callThresholdMinutes ?? 5);
        setIncidentThreshold(twilio.incidentThresholdMinutes ?? 5);
        setWebhookType(webhook.webhookType || 'slack');
        setWebhookUrl(webhook.webhookUrl || '');
        setWebhookEnabled(!!webhook.webhookEnabled);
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

  const onSaveWebhook = async () => {
    setSavingWebhook(true);
    setError(null);
    setSuccess(null);
    try {
      await apiClient.updateWebhookSettings({
        webhookType,
        webhookUrl,
        webhookEnabled,
      });
      setSuccess('Webhook settings saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save webhook settings');
    } finally {
      setSavingWebhook(false);
    }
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

  const onSaveTwilio = async () => {
    setSavingTwilio(true);
    setError(null);
    setSuccess(null);
    try {
      await apiClient.updateTwilioSettings({
        twilioAccountSid,
        twilioFromNumber,
        callThresholdMinutes: threshold,
        incidentThresholdMinutes: incidentThreshold,
      });
      setSuccess('Twilio settings saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save Twilio settings');
    } finally {
      setSavingTwilio(false);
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

          <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50 mb-4">
              Twilio
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              Provide your Twilio credentials and call threshold. Calls will be placed to selected contacts when a service is down for the configured time.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Account SID</label>
                <input
                  type="text"
                  value={twilioAccountSid}
                  onChange={(e) => setTwilioAccountSid(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Auth Token (for validation only)</label>
                <input
                  type="password"
                  value={twilioAuthToken}
                  onChange={(e) => setTwilioAuthToken(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  placeholder="••••••••"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    setSuccess(null);
                    try {
                      const res = await apiClient.validateTwilioCredentials({
                        twilioAccountSid,
                        twilioAuthToken,
                      });
                      setAvailableNumbers(res.numbers || []);
                      setSuccess('Credentials validated. Numbers fetched.');
                    } catch (e) {
                      setAvailableNumbers([]);
                      setError(e instanceof Error ? e.message : 'Failed to validate credentials');
                    }
                  }}
                  className="px-3 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                >
                  Validate & Fetch Numbers
                </button>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">From Number</label>
                {availableNumbers.length > 0 ? (
                  <select
                    value={twilioFromNumber}
                    onChange={(e) => setTwilioFromNumber(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  >
                    <option value="">Select a number</option>
                    {availableNumbers.map((n) => (
                      <option key={n.sid} value={n.phoneNumber}>
                        {n.phoneNumber}{n.friendlyName ? ` - ${n.friendlyName}` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="tel"
                    value={twilioFromNumber}
                    onChange={(e) => setTwilioFromNumber(e.target.value)}
                    className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                    placeholder="+14155552671"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Call After (minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value || '1', 10))}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                />
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Time before placing a call when a service is down
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Incident Threshold (minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={incidentThreshold}
                  onChange={(e) => setIncidentThreshold(parseInt(e.target.value || '1', 10))}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                />
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Time before automatically creating an incident when a service is down
                </p>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={onSaveTwilio}
                disabled={savingTwilio}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                {savingTwilio ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50 mb-4">
              Webhook
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              Configure a webhook to notify Slack or Discord when an incident is triggered.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Provider</label>
                <select
                  value={webhookType}
                  onChange={(e) => setWebhookType(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                >
                  <option value="slack">Slack</option>
                  <option value="discord">Discord</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Enabled</label>
                <div className="mt-2">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={webhookEnabled}
                      onChange={(e) => setWebhookEnabled(e.target.checked)}
                      className="h-4 w-4"
                    />
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">Enable webhook</span>
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Webhook URL</label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  placeholder={webhookType === 'slack' ? 'https://hooks.slack.com/services/...' : 'https://discord.com/api/webhooks/...'}
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={onSaveWebhook}
                disabled={savingWebhook}
                className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                {savingWebhook ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  setSuccess(null);
                  try {
                    const res = await apiClient.sendWebhookTest();
                    if (res?.ok) setSuccess('Test webhook sent.');
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Failed to send test webhook');
                  }
                }}
                disabled={!webhookEnabled || !webhookUrl || !webhookType}
                className="ml-2 px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
              >
                Send test
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


