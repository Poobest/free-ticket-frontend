'use client';

import { useEffect } from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-white shadow-lg ${
        type === 'success' ? 'bg-green-600' : 'bg-red-500'
      }`}
    >
      <span className="text-sm">{message}</span>
      <button onClick={onClose} className="ml-2 text-white hover:opacity-75">
        ✕
      </button>
    </div>
  );
}
