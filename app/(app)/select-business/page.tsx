
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import {
  Building2,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Store,
  LockKeyhole,
} from "lucide-react";

type Business = {
  membershipId: string;
  businessId: string;
  name: string;
  storeCode: string;
  city: string | null;
  state: string | null;
  gstin: string | null;
  setupCompleted: boolean;
  role: string;
  isOwner: boolean;
  isActive: boolean;
  hasStorePassword: boolean;
  canManageStorePasswords: boolean;
};

export default function SelectBusinessPage() {
  const router = useRouter();

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.myBusinesses();
      setBusinesses(response.data ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load stores.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  function updatePassword(businessId: string, value: string) {
    setPasswords((current) => ({
      ...current,
      [businessId]: value,
    }));
  }

  async function enterStore(business: Business) {
    const password = passwords[business.businessId] ?? "";

    if (!password.trim()) {
      setError("Enter this store's password.");
      return;
    }

    setWorkingId(business.businessId);
    setError("");
    setSuccess("");

    try {
      await api.switchBusiness(business.businessId, password);

      router.replace(
        business.setupCompleted ? "/dashboard" : "/settings",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to enter this store.",
      );
      setWorkingId("");
    }
  }

  async function configureAndEnterStore(business: Business) {
    const password = passwords[business.businessId] ?? "";

    if (password.length < 8) {
      setError("Store password must contain at least 8 characters.");
      return;
    }

    setWorkingId(business.businessId);
    setError("");
    setSuccess("");

    try {
      await api.setStorePassword(business.businessId, password);

      await api.switchBusiness(business.businessId, password);

      router.replace(
        business.setupCompleted ? "/dashboard" : "/settings",
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to configure or enter this store.",
      );
      setWorkingId("");
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading your stores...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">

        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Store className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold text-slate-900">
              BillMint
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">

          <div className="mb-7">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Building2 className="h-6 w-6" />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Select your store
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Choose a store and enter its unique password to continue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div className="space-y-4">
            {businesses.map((business) => {
              const busy = workingId === business.businessId;
              const password = passwords[business.businessId] ?? "";

              return (
                <div
                  key={business.businessId}
                  className="rounded-xl border border-slate-200 p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <Building2 className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900">
                          {business.name}
                        </h2>

                        {business.isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Current store
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        {business.storeCode}
                        {business.city ? ` · ${business.city}` : ""}
                        {business.state ? `, ${business.state}` : ""}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {business.role}
                        {business.isOwner ? " · Owner" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      {business.hasStorePassword
                        ? "Store password"
                        : "Create unique store password"}
                    </label>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                        <input
                          type="password"
                          value={password}
                          onChange={(e) =>
                            updatePassword(
                              business.businessId,
                              e.target.value,
                            )
                          }
                          placeholder="Enter store password"
                          autoComplete="new-password"
                          className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                        />
                      </div>

                      {business.hasStorePassword ? (
                        <button
                          type="button"
                          disabled={Boolean(workingId)}
                          onClick={() => void enterStore(business)}
                          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                          {busy ? "Verifying..." : "Enter Store"}
                        </button>
                      ) : business.canManageStorePasswords ? (
                        <button
                          type="button"
                          disabled={Boolean(workingId)}
                          onClick={() =>
                            void configureAndEnterStore(business)
                          }
                          className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                          {busy ? "Saving..." : "Set Password & Enter"}
                        </button>
                      ) : (
                        <span className="self-center text-xs text-amber-700">
                          Waiting for Central Store owner to configure password.
                        </span>
                      )}
                    </div>

                    {!business.hasStorePassword &&
                      business.canManageStorePasswords && (
                        <p className="mt-2 text-xs text-slate-500">
                          Use a different password for every store. Minimum 8 characters.
                        </p>
                      )}
                  </div>
                </div>
              );
            })}
          </div>

          {businesses.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">
              No active stores are linked to this account.
            </p>
          )}

          <p className="mt-6 text-xs leading-5 text-slate-500">
            Each store has its own inventory, sales, purchases, reports and
            permissions. Your selected store determines the active data.
          </p>
        </section>
      </div>
    </main>
  );
}
