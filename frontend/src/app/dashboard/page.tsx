'use client';

import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import ServicesTable, { ServicesTableRef } from '@/components/services-table';
import CreateServiceModal from '@/components/create-service-modal';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const refreshTableRef = useRef<ServicesTableRef>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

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

          {/* Account Information */}
          <div className="rounded-lg bg-white dark:bg-zinc-900 p-6 shadow">
            <h2 className="text-lg font-semibold text-black dark:text-zinc-50 mb-4">
              Account Information
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <dt className="text-sm text-zinc-500 dark:text-zinc-400">Name</dt>
                <dd className="mt-1 text-sm font-medium text-black dark:text-zinc-50">{user.name}</dd>
              </div>
              <div>
                <dt className="text-sm text-zinc-500 dark:text-zinc-400">Email</dt>
                <dd className="mt-1 text-sm font-medium text-black dark:text-zinc-50">{user.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-zinc-500 dark:text-zinc-400">User ID</dt>
                <dd className="mt-1 text-sm font-medium text-black dark:text-zinc-50 font-mono text-xs">{user.id}</dd>
              </div>
            </dl>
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
          }, 300);
        }}
      />
    </div>
  );
}

