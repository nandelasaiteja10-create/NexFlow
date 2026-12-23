"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";
import { useNexFlow } from "@/lib/store";
import { Department, Role } from "@/types/nexflow";

function getPasswordStrength(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function RegisterPage() {
  const router = useRouter();
  const { signup, dbMode } = useNexFlow();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [department, setDepartment] = useState<Department>("Operations");
  const [role, setRole] = useState<Role>("admin");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      setError("Password must be 8+ characters and include an uppercase letter and a number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }
    if (!acceptTerms) {
      setError("Please accept the Terms and Conditions and Privacy Policy to continue.");
      return;
    }

    setLoading(true);
    const res = await signup({ name, email, company, department, role, password });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Could not create account.");
      return;
    }

    if (res.needsEmailConfirm) {
      setSuccess(
        `Registration successful! We sent a verification link to ${email.trim()}. Please verify your email before logging in.`
      );
      return;
    }

    setSuccess("Account created successfully! Redirecting to your NEXFLOW dashboard…");
    setTimeout(() => router.push("/dashboard"), 500);
  };

  return (
    <AuthSplitLayout
      badge="Create Your NEXFLOW Account"
      heading="Launch your workspace in under 30 seconds."
      subheading="Register with Google, LinkedIn, Facebook, or email & password. Passwords are managed securely by Supabase Auth — never stored in plain text."
    >
      <div className="p-7 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Create account</h2>
            <p className="mt-1 text-xs text-slate-500">
              Already registered?{" "}
              <Link href="/login" className="font-semibold text-[#2563EB] hover:underline">
                Sign in instead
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
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium leading-snug text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        {/* Social OAuth Buttons in Exact Order: Google -> LinkedIn -> Facebook + OR divider */}
        <SocialAuthButtons onError={setError} disabled={loading} />

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ananya Verma"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Work Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ananya@company.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Company</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Acme Corp"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
              >
                <option>Operations</option>
                <option>Engineering</option>
                <option>Finance</option>
                <option>Marketing</option>
                <option>Sales</option>
                <option>HR</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Workspace Role</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "admin", label: "Admin" },
                  { value: "finance", label: "Finance" },
                  { value: "employee", label: "Employee" },
                ] as const
              ).map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    role === r.value
                      ? "border-[#2563EB] bg-blue-50 text-[#2563EB] ring-1 ring-[#2563EB]/25"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPass ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8+ chars, uppercase & number"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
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
            {password.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1">
                {[1, 2, 3, 4].map((lvl) => (
                  <div
                    key={lvl}
                    className={`h-1 flex-1 rounded-full transition-all ${
                      strength >= lvl
                        ? strength <= 1
                          ? "bg-rose-400"
                          : strength === 2
                          ? "bg-amber-400"
                          : strength === 3
                          ? "bg-sky-500"
                          : "bg-emerald-500"
                        : "bg-slate-200"
                    }`}
                  />
                ))}
                <span className="ml-1 text-[10px] font-medium text-slate-500">
                  {strength <= 1 ? "Weak" : strength === 2 ? "Fair" : strength === 3 ? "Good" : "Strong"}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPass ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className={`w-full rounded-xl border bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 ${
                  confirmPassword.length > 0 && confirmPassword !== password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-200 focus:border-[#2563EB] focus:ring-[#06B6D4]/25"
                }`}
              />
            </div>
            {confirmPassword.length > 0 && confirmPassword !== password && (
              <p className="mt-1 text-[11px] font-medium text-rose-600">Passwords do not match.</p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2 pt-1 text-[11.5px] leading-snug text-slate-600">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
            />
            <span>
              I accept the{" "}
              <Link href="/about#terms" className="font-semibold text-[#2563EB] hover:underline">
                Terms and Conditions
              </Link>{" "}
              and{" "}
              <Link href="/about#privacy" className="font-semibold text-[#2563EB] hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="nf-btn-gradient mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account…
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {dbMode !== "supabase" && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-snug text-amber-800 ring-1 ring-amber-200/70">
            <strong>Supabase setup needed:</strong> Add{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> &amp;{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (or{" "}
            <code className="font-mono">VITE_SUPABASE_*</code>) to <code className="font-mono">.env.local</code>,
            run <code className="font-mono">supabase/schema.sql</code>, and enable Google, LinkedIn (OIDC), and Facebook in Supabase Auth.
          </p>
        )}
      </div>
    </AuthSplitLayout>
  );
}
