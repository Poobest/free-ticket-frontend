'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuth } from '@/lib/auth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    clearAuth();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-48 flex flex-col bg-gray-800 text-white p-4">
        <div className="mb-8 text-xl font-bold">Admin</div>
        <nav className="flex flex-col gap-2 flex-1">
          <Link
            href="/admin/concerts"
            className={`px-3 py-2 rounded-md text-sm ${
              pathname === '/admin/concerts' ? 'bg-gray-600 font-semibold' : 'hover:bg-gray-700'
            }`}
          >
            🏠 Home
          </Link>
          <Link
            href="/admin/history"
            className={`px-3 py-2 rounded-md text-sm ${
              pathname === '/admin/history' ? 'bg-gray-600 font-semibold' : 'hover:bg-gray-700'
            }`}
          >
            📋 History
          </Link>
        </nav>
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
