'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { Reservation } from '@/lib/types';
import { parseApiError } from '@/lib/parseError';
import HistoryTable from '@/components/admin/HistoryTable';
import Toast from '@/components/ui/Toast';

export default function AdminHistoryPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const res = await api.get(`/admin/reservations?page=${page}&limit=20`);
        setReservations(res.data.data);
        setTotal(res.data.total);
      } catch (err) {
        setToast({ message: parseApiError(err), type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [page]);

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <h1 className="text-xl font-semibold mb-6">Reservation History</h1>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading...</p>
      ) : (
        <HistoryTable
          reservations={reservations}
          total={total}
          page={page}
          onPageChange={setPage}
        />
      )}
    </>
  );
}
