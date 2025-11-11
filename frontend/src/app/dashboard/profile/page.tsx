'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '@/lib/api';

export default function ProfilePage() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? '');
  const [mobileRaw, setMobileRaw] = useState(user?.mobile ?? '');
  const [mobileDisplay, setMobileDisplay] = useState(user?.mobile ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Visual phone formatter based on country code (non-destructive; raw kept separately)
  const formatPhoneForDisplay = (raw: string): string => {
    if (!raw) return '';
    // Normalize: keep leading + and digits only
    const normalized = raw.replace(/[^\d+]/g, '');
    const hasPlus = normalized.startsWith('+');
    const digits = normalized.replace(/\D/g, '');
    const withPlus = hasPlus ? `+${digits}` : digits;

    // Helper to chunk
    const chunk = (s: string, sizes: number[]) => {
      const parts: string[] = [];
      let i = 0;
      for (const size of sizes) {
        if (i >= s.length) break;
        parts.push(s.slice(i, i + size));
        i += size;
      }
      if (i < s.length) parts.push(s.slice(i));
      return parts.join(' ');
    };

    // North America +1: +1 (AAA) BBB-CCCC
    if (withPlus.startsWith('+1')) {
      const rest = digits.slice(1);
      if (rest.length <= 3) return `+1 ${rest}`;
      if (rest.length <= 6) return `+1 (${rest.slice(0, 3)}) ${rest.slice(3)}`;
      return `+1 (${rest.slice(0, 3)}) ${rest.slice(3, 6)}-${rest.slice(6, 10)}`.trim();
    }

    // UK +44: +44 7xxx xxx xxx or general grouping
    if (withPlus.startsWith('+44')) {
      const rest = digits.slice(2);
      return `+44 ${chunk(rest, [2, 4, 4])}`.trim();
    }

    // AU +61
    if (withPlus.startsWith('+61')) {
      const rest = digits.slice(2);
      return `+61 ${chunk(rest, [1, 4, 4])}`.trim();
    }

    // IN +91
    if (withPlus.startsWith('+91')) {
      const rest = digits.slice(2);
      return `+91 ${chunk(rest, [5, 5])}`.trim();
    }

    // Fallback: keep plus and space-group every 3-4
    if (hasPlus) {
      const ccLen = Math.min(3, digits.length); // naive
      const cc = digits.slice(0, ccLen);
      const rest = digits.slice(ccLen);
      return `+${cc} ${chunk(rest, [3, 3, 4, 4])}`.trim();
    }

    // No country code provided: format like local 3-3-4
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`.trim();
  };

  const normalizePhoneInput = (value: string): string => {
    // Allow leading +, digits otherwise
    const cleaned = value.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+')) {
      return `+${cleaned.slice(1).replace(/\D/g, '')}`;
    }
    return cleaned.replace(/\D/g, '');
  };

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  useEffect(() => {
    // Load latest profile (ensures mobile field is present)
    if (isAuthenticated && user) {
      apiClient.getProfile()
        .then((p) => {
          console.log('Profile loaded:', p); // Debug log
          setName(p.name || '');
          const raw = p.mobile || '';
          setMobileRaw(raw);
          setMobileDisplay(formatPhoneForDisplay(raw));
        })
        .catch((err) => {
          console.error('Failed to load profile:', err);
        });
    }
  }, [isAuthenticated, user]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-black dark:text-zinc-50">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await apiClient.updateProfile({ name, mobile: mobileRaw });
      // Persist latest profile to local storage for header, etc.
      apiClient.setUser(updated);
      setSuccess('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-black dark:text-zinc-50">
                My Profile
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
              Profile
            </h2>

            <form className="space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Mobile
                </label>
                <input
                  type="tel"
                  value={mobileDisplay}
                  onChange={(e) => {
                    const raw = normalizePhoneInput(e.target.value);
                    setMobileRaw(raw);
                    setMobileDisplay(formatPhoneForDisplay(raw));
                  }}
                  className="mt-1 block w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-black dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-zinc-500"
                  placeholder="+1 415 555 2671"
                  required
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              )}
              {success && (
                <p className="text-sm text-green-600 dark:text-green-400">{success}</p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-black dark:bg-zinc-50 dark:text-black rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
 

