
"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") || "");
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError("");

    if (!token) {
      setError("Invalid or missing reset link.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.resetPassword(
        token,
        password,
        confirmPassword
      );

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-8">

        <h1 className="text-2xl font-bold text-slate-900 mb-2">
          Reset Password
        </h1>

        <p className="text-sm text-slate-500 mb-7">
          Create a new password for your BillMint account.
        </p>

        {success ? (
          <div className="space-y-5">
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 text-sm">
              Your password has been reset successfully.
              You can now log in using your new password.
            </div>

            <Link
              href="/login"
              className="btn-primary block text-center w-full py-2.5"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 text-sm mb-5">
                {error}
              </div>
            )}

            {!token ? (
              <div className="text-sm text-slate-600">
                {typeof window !== "undefined" &&
                window.location.search.includes("token=")
                  ? "Loading reset link..."
                  : "Reset token is missing. Please request a new reset link."}

                <Link
                  href="/forgot-password"
                  className="block text-brand-600 mt-4"
                >
                  Request another reset link
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >
                <div>
                  <label className="label" htmlFor="password">
                    New Password
                  </label>

                  <input
                    id="password"
                    type="password"
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <p className="text-xs text-slate-500 mt-2">
                    At least 8 characters, including uppercase,
                    lowercase, and a number.
                  </p>
                </div>

                <div>
                  <label
                    className="label"
                    htmlFor="confirmPassword"
                  >
                    Confirm New Password
                  </label>

                  <input
                    id="confirmPassword"
                    type="password"
                    className="input"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-2.5 disabled:opacity-50"
                >
                  {loading
                    ? "Resetting..."
                    : "Reset Password"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
