"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";
import { useNexFlow } from "@/lib/store";
import { Role } from "@/types/nexflow";

const DEMO_ACCOUNTS: { role: Role; label: string; email: string; badge: string; accent: string }[] = [
  {
    role: "admin",
    label: "Admin (VP Ops)",
    email: "saiteja@nexflow.ai",
    badge: "Full Access",
    accent: "hover:border-indigo-400 hover:bg-indigo-50/70",
  },
  {
    role: "finance",
    label: "Finance Manager",
    email: "priya.sharma@nexflow.ai",
    badge: "Finance",
    accent: "hover:border-emerald-400 hover:bg-emerald-50/70",
  },
  {
    role: "employee",
    label: "Employee",
    email: "alex.rivera@nexflow.ai",
    badge: "Self-Service",
    accent: "hover:border-amber-400 hover:bg-amber-50/70",
  },
];

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, demoLogin, dbMode } = useNexFlow();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramErr = searchParams.get("error");
    if (paramErr === "session_required") {
      setError("Please sign in to access the protected NEXFLOW dashboard.");
    } else if (paramErr === "missing_auth_code") {
      setError("Authentication callback was incomplete. Please try signing in again.");
    } else if (paramErr) {
      setError(paramErr);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Incorrect email or password.");
      return;
    }

    try {
      if (rememberMe) localStorage.setItem("nexflow_remember_email", email.trim());
      else localStorage.removeItem("nexflow_remember_email");
    } catch {
      // ignore storage errors
    }

    setSuccess("Signed in successfully! Redirecting to dashboard…");
    setTimeout(() => router.push("/dashboard"), 380);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nexflow_remember_email");
      if (saved) setEmail(saved);
    } catch {
      // ignore
    }
  }, []);

  const handleDemo = (role: Role) => {
    setError("");
    setLoading(true);
    setTimeout(() => {
      demoLogin(role);
      router.push("/dashboard");
    }, 220);
  };

  return (
    <div className="p-7 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to NEXFLOW</h2>
          <p className="mt-1 text-xs text-slate-500">
            New to NEXFLOW?{" "}
            <Link href="/register" className="font-semibold text-[#2563EB] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${
            dbMode === "supabase"
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : "bg-amber-50 text-amber-700 ring-amber-200"
          }`}
        >
          <Database className="h-3 w-3" />
          {dbMode === "supabase" ? "Supabase Live" : "Local Sandbox"}
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-snug text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {success}
        </div>
      )}

      {/* Social OAuth Buttons in Exact Order: Google -> LinkedIn -> Facebook + OR divider */}
      <SocialAuthButtons onError={setError} disabled={loading} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Work Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <Link
              href="/forgot-password"
              className="text-[11px] font-semibold text-[#2563EB] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type={showPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-slate-900 transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
            />
            <button
              type="button"
              aria-label="Toggle password visibility"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
          />
          Remember me on this device
        </label>

        <button
          type="submit"
          disabled={loading}
          className="nf-btn-gradient inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Local Sandbox Quick Access — clearly separated & shown only when Supabase isn't live */}
      {dbMode !== "supabase" && (
        <div className="mt-6">
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-slate-200" />
            <span className="mx-3 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3 w-3 text-[#7C3AED]" /> Sandbox Role Preview
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <div className="mt-2 space-y-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                disabled={loading}
                onClick={() => handleDemo(acc.role)}
                className={`flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-left transition ${acc.accent}`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{acc.label}</p>
                  <p className="font-mono text-[10.5px] text-slate-500">{acc.email}</p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                  {acc.badge} →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        Protected by Supabase Auth &amp; Row Level Security
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthSplitLayout
      badge="Secure Authentication"
      heading="Welcome back to your automated operations hub."
      subheading="Sign in with Google, LinkedIn, Facebook, or email & password — all unified under NEXFLOW account management and Supabase RLS."
    >
      <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading sign in…</div>}>
        <LoginFormInner />
      </Suspense>
    </AuthSplitLayout>
  );
}
