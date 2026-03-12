"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { decodeJwt, setUserAuth, setAdminAuth } from "@/lib/auth";
import { parseApiError } from "@/lib/parseError";
import Toast from "@/components/ui/Toast";

type Step = "credentials" | "adminKey";

export default function LoginPage() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [pendingToken, setPendingToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function validateCredentials(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!email.trim()) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = "Invalid email format";
    if (!password) errors.password = "Password is required";
    return errors;
  }

  function validateAdminKey(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!adminKey.trim()) errors.adminKey = "Admin key is required";
    return errors;
  }

  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validateCredentials();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/login`,
        { email, password },
      );
      const token: string = res.data.accessToken;
      const payload = decodeJwt(token);
      if (payload?.role === "admin") {
        setPendingToken(token);
        setStep("adminKey");
      } else {
        setUserAuth(token);
        router.push("/user");
      }
    } catch (err) {
      setToast({ message: parseApiError(err), type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminKeySubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validateAdminKey();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/admin/reservations?page=1&limit=1`,
        {
          headers: {
            Authorization: `Bearer ${pendingToken}`,
            "x-admin-key": adminKey,
          },
        },
      );
      setAdminAuth(pendingToken, adminKey);
      router.push("/admin/concerts");
    } catch (err) {
      if (
        (err as { response?: { status?: number } }).response?.status === 401
      ) {
        setFieldErrors({ adminKey: "Invalid admin key" });
      } else {
        setToast({ message: parseApiError(err), type: "error" });
      }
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

      {step === "credentials" ? (
        <>
          <h1 className="text-2xl font-bold text-center mb-6 text-black">Free Ticket</h1>
          <form
            onSubmit={handleCredentialsSubmit}
            className="flex flex-col gap-4"
          >
            <div>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: "" }));
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.email ? "border-red-500" : "border-gray-300"}`}
              />
              {fieldErrors.email && (
                <p className="text-red-500 text-sm mt-1">{fieldErrors.email}</p>
              )}
            </div>
            <div>
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.password ? "border-red-500" : "border-gray-300"}`}
              />
              {fieldErrors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {fieldErrors.password}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-500">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-blue-600 hover:underline">
              Register
            </Link>
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold mb-6">Welcome, Admin</h1>
          <form onSubmit={handleAdminKeySubmit} className="flex flex-col gap-4">
            <div>
              <input
                type="text"
                placeholder="Admin Key"
                value={adminKey}
                onChange={(e) => {
                  setAdminKey(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, adminKey: "" }));
                }}
                className={`w-full rounded-md border px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-blue-500 ${fieldErrors.adminKey ? "border-red-500" : "border-gray-300"}`}
              />
              {fieldErrors.adminKey && (
                <p className="text-red-500 text-sm mt-1">
                  {fieldErrors.adminKey}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Continue"}
            </button>
          </form>
        </>
      )}
    </>
  );
}
