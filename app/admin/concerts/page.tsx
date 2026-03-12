"use client";

import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { Concert, Reservation } from "@/lib/types";
import { parseApiError } from "@/lib/parseError";
import StatsCard from "@/components/admin/StatsCard";
import ConcertCard from "@/components/admin/ConcertCard";
import ConcertForm from "@/components/admin/ConcertForm";
import Modal from "@/components/ui/Modal";
import Toast from "@/components/ui/Toast";

type Tab = "overview" | "create";

export default function AdminConcertsPage() {
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [cancelledCount, setCancelledCount] = useState(0);
  const [tab, setTab] = useState<Tab>("overview");
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchData() {
    setLoading(true);
    try {
      const [concertRes, reservationRes] = await Promise.all([
        api.get("/concerts?page=1&limit=100"),
        api.get("/admin/reservations?page=1&limit=100"),
      ]);
      setConcerts(concertRes.data.data);
      const reservations: Reservation[] = reservationRes.data.data;
      setActiveCount(reservations.filter((r) => r.status === "active").length);
      setCancelledCount(
        reservations.filter((r) => r.status === "cancelled").length,
      );
    } catch (err) {
      setToast({ message: parseApiError(err), type: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const totalSeats = concerts.reduce((sum, c) => sum + c.totalSeats, 0);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/concerts/${deleteTarget.id}`);
      setDeleteTarget(null);
      setToast({ message: "Delete successfully", type: "success" });
      fetchData();
    } catch (err) {
      setToast({ message: parseApiError(err), type: "error" });
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <Modal
        isOpen={deleteTarget !== null}
        title="Confirm Delete"
        message={`Are you sure to delete "${deleteTarget?.name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteLoading}
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatsCard
          title="Total of seats"
          value={totalSeats}
          icon="🪑"
          color="blue"
        />
        <StatsCard
          title="Reserve"
          value={activeCount}
          icon="✅"
          color="green"
        />
        <StatsCard
          title="Cancel"
          value={cancelledCount}
          icon="❌"
          color="red"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200 mb-6">
        {(["overview", "create"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 text-sm font-medium capitalize border-b-2 transition-colors ${
              tab === t
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "overview" && (
        <div className="flex flex-col gap-3">
          {loading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : concerts.length === 0 ? (
            <p className="text-gray-400 text-sm">No concerts yet.</p>
          ) : (
            concerts.map((c) => (
              <ConcertCard
                key={c.id}
                concert={c}
                onDelete={(id, name) => setDeleteTarget({ id, name })}
              />
            ))
          )}
        </div>
      )}

      {tab === "create" && (
        <ConcertForm
          onSuccess={() => {
            setTab("overview");
            fetchData();
          }}
        />
      )}
    </>
  );
}
