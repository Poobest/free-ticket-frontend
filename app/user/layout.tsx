'use client';

import { useRouter } from 'next/navigation';
import { clearAuth } from '@/lib/auth';

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  function handleLogout() {
    clearAuth();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-48 flex flex-col bg-gray-800 text-white p-4">
        <div className="mb-8 text-xl font-bold">User</div>
        <div className="flex-1" />
        <button
          onClick={handleLogout}
          className="px-3 py-2 rounded-md text-sm text-left hover:bg-gray-700"
        >
          ↪ Logout
        </button>
      </aside>
      <main className="flex-1 p-6 bg-gray-50">{children}</main>
    </div>
  );
}
