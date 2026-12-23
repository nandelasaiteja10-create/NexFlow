"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError("Please enter a valid email address.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Password reset emails require live Supabase configuration. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and configure SMTP / Auth URL settings in Supabase."
      );
      return;
    }

    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleaned, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      badge="Account Recovery"
      heading="Reset your password securely."
      subheading="Password recovery links are signed and delivered through Supabase Auth with automatic expiration protection."
    >
      <div className="p-7 sm:p-8">
        <Link
          href="/login"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Forgot your password?</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Enter the email linked to your NEXFLOW account and we&apos;ll send a secure reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Reset link sent
            </div>
            <p className="mt-1 leading-relaxed">
              Check <strong>{email}</strong> for your password recovery link. Open it on this device
              to choose a new password.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="nf-btn-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {loading ? "Sending reset link…" : "Send Password Reset Link"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </AuthSplitLayout>
  );
}
