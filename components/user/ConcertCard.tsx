'use client';

import { Concert } from '@/lib/types';

interface ConcertCardProps {
  concert: Concert;
  reservationId: string | null;
  onReserve: (concertId: string) => void;
  onCancel: (reservationId: string) => void;
  loading: boolean;
}

export default function ConcertCard({ concert, reservationId, onReserve, onCancel, loading }: ConcertCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 w-full">
      <h3 className="text-blue-600 font-semibold text-lg mb-2">{concert.name}</h3>
      {concert.description && (
        <p className="text-gray-500 text-sm mb-4">{concert.description}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-gray-600 text-sm">
          🧑 {concert.totalSeats.toLocaleString()}
        </span>
        {reservationId !== null ? (
          <button
            onClick={() => onCancel(reservationId)}
            disabled={loading}
            className="flex items-center gap-2 rounded-md bg-red-500 px-3 py-1.5 text-sm text-white hover:bg-red-600 disabled:opacity-50"
          >
            {loading && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            Cancel
          </button>
        ) : (
          <button
            onClick={() => onReserve(concert.id)}
            disabled={loading}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            )}
            Reserve
          </button>
        )}
      </div>
    </div>
  );
}
