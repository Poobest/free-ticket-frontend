"use client";

import { useState } from "react";
import api from "@/lib/axios";
import { parseApiError } from "@/lib/parseError";
import Toast from "@/components/ui/Toast";

interface ConcertFormProps {
  onSuccess: () => void;
}

export default function ConcertForm({ onSuccess }: ConcertFormProps) {
  const [name, setName] = useState("");
  const [totalSeats, setTotalSeats] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Concert name is required";
    if (!totalSeats || Number(totalSeats) < 1)
      errors.totalSeats = "Must be at least 1";
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await api.post("/admin/concerts", {
        name,
        description,
        totalSeats: Number(totalSeats),
      });
      setName("");
      setTotalSeats("");
      setDescription("");
      setToast({ message: "Create successfully", type: "success" });
      onSuccess();
    } catch (err) {
      setToast({ message: parseApiError(err), type: "error" });
    } finally {
      setLoading(false);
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

      <h2 className="text-lg font-semibold mb-4">Create</h2>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">
              Concert Name
            </label>
            <input
              type="text"
              placeholder="Concert Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: "" }));
              }}
              className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 text-black ${fieldErrors.name ? "border-red-500" : "border-gray-300"}`}
            />
            {fieldErrors.name && (
              <p className="text-red-500 text-sm mt-1">{fieldErrors.name}</p>
            )}
          </div>
          <div className="w-40">
            <label className="block text-sm text-gray-600 mb-1">
              Total of seat
            </label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                value={totalSeats}
                onChange={(e) => {
                  setTotalSeats(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, totalSeats: "" }));
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 text-black ${fieldErrors.totalSeats ? "border-red-500" : "border-gray-300"}`}
              />
              <span>🧑</span>
            </div>
            {fieldErrors.totalSeats && (
              <p className="text-red-500 text-sm mt-1">
                {fieldErrors.totalSeats}
              </p>
            )}
          </div>
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 text-black"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Saving..." : "💾 Save"}
          </button>
        </div>
      </form>
    </>
  );
}
