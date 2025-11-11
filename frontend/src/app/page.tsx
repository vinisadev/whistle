'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import StatusPage from '@/components/status-page';

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkSetup = async () => {
      try {
        const { hasUsers } = await apiClient.hasUsers();
        if (!hasUsers) {
          // No users exist, redirect to setup
          router.push('/setup');
        } else {
          setChecking(false);
        }
      } catch (err) {
        // If check fails, show status page anyway
        setChecking(false);
      }
    };

    checkSetup();
  }, [router]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-black dark:text-zinc-50">Loading...</div>
      </div>
    );
  }

  return <StatusPage />;
}
