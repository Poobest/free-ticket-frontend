'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { Concert, Reservation } from '@/lib/types';
import { parseApiError } from '@/lib/parseError';
import ConcertCard from '@/components/user/ConcertCard';
import Toast from '@/components/ui/Toast';

export default function UserPage() {
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [reservationMap, setReservationMap] = useState<Map<string, string>>(new Map());
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [concertRes, reservationRes] = await Promise.all([
          api.get('/concerts?page=1&limit=100'),
          api.get('/reservations?page=1&limit=100'),
        ]);
        setConcerts(concertRes.data.data);
        const map = new Map<string, string>();
        (reservationRes.data.data as Reservation[])
          .filter(r => r.status === 'active')
          .forEach(r => map.set(r.concertId, r.id));
        setReservationMap(map);
      } catch (err) {
        setToast({ message: parseApiError(err), type: 'error' });
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  async function handleReserve(concertId: string) {
    setLoadingId(concertId);
    try {
      const res = await api.post('/reservations', { concertId });
      setReservationMap(prev => new Map(prev).set(concertId, res.data.id));
      setToast({ message: 'Reserved successfully', type: 'success' });
    } catch (err) {
      setToast({ message: parseApiError(err), type: 'error' });
    } finally {
      setLoadingId(null);
    }
  }

  async function handleCancel(reservationId: string) {
    const concertId = [...reservationMap.entries()].find(([, rid]) => rid === reservationId)?.[0];
    if (!concertId) return;
    setLoadingId(concertId);
    try {
      await api.delete(`/reservations/${reservationId}`);
      setReservationMap(prev => {
        const next = new Map(prev);
        next.delete(concertId);
        return next;
      });
      setToast({ message: 'Cancelled successfully', type: 'success' });
    } catch (err) {
      setToast({ message: parseApiError(err), type: 'error' });
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {loading ? (
        <p className="text-gray-400 text-sm">Loading...</p>
      ) : concerts.length === 0 ? (
        <p className="text-gray-400 text-sm">No concerts available.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {concerts.map(c => (
            <ConcertCard
              key={c.id}
              concert={c}
              reservationId={reservationMap.get(c.id) ?? null}
              onReserve={handleReserve}
              onCancel={handleCancel}
              loading={loadingId === c.id}
            />
          ))}
        </div>
      )}
    </>
  );
}
