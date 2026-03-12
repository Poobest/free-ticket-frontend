'use client';

import { Concert } from '@/lib/types';

interface ConcertCardProps {
  concert: Concert;
  onDelete: (id: string, name: string) => void;
}

export default function ConcertCard({ concert, onDelete }: ConcertCardProps) {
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
        <button
          onClick={() => onDelete(concert.id, concert.name)}
          className="flex items-center gap-1 rounded-md bg-red-500 px-3 py-1.5 text-sm text-white hover:bg-red-600"
        >
          🗑 Delete
        </button>
      </div>
    </div>
  );
}
