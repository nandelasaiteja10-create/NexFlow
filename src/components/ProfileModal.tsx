"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Database, KeyRound, ShieldCheck, User, X } from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/rbac";

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dbMode, updateUserProfile } = useNexFlow();
  const [fullName, setFullName] = useState(state.currentUser.name);
  const [avatarUrl, setAvatarUrl] = useState(state.currentUser.avatarUrl || "");
  const [company, setCompany] = useState(state.currentUser.company || "NEXFLOW Workspace");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    const res = await updateUserProfile({
      full_name: fullName.trim(),
      avatar_url: avatarUrl.trim() || null,
      company: company.trim() || "NEXFLOW Workspace",
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error || "Could not update profile.");
    } else {
      setMessage(
        dbMode === "supabase"
          ? "Saved to Supabase user_profiles."
          : "Updated locally (Local Sandbox)."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Account and Profile Settings"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#7C3AED]/25 bg-white shadow-elevated animate-fade-up"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-white">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Account &amp; Profile</h2>
              <p className="text-[11px] text-slate-500">
                Provider:{" "}
                <span className="font-mono font-semibold text-[#7C3AED]">
                  {state.currentUser.authProvider || "email"}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3 w-3" /> {ROLE_LABELS[state.currentUser.role].label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ring-1 ${
                dbMode === "supabase"
                  ? "bg-blue-50 text-blue-700 ring-blue-200"
                  : "bg-amber-50 text-amber-700 ring-amber-200"
              }`}
            >
              <Database className="h-3 w-3" />
              {dbMode === "supabase" ? "Supabase RLS Active" : "Local Sandbox"}
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          {message && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> {message}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
            <input
              disabled
              value={state.currentUser.email}
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Company</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Avatar URL (Optional)
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#06B6D4]/25"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <Link
              href="/forgot-password"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" /> Reset Password
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="nf-btn-gradient rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
