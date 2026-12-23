"use client";

import { cn } from "@/lib/utils";

const STYLE_MAP: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200/80",
  approved: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  settled: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  fulfilled: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  executed: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  flagged: "bg-rose-50 text-rose-700 ring-rose-200/80",
  overdue: "bg-orange-50 text-orange-700 ring-orange-200/80",
  rejected: "bg-slate-100 text-slate-600 ring-slate-200",
  denied: "bg-rose-50 text-rose-700 ring-rose-200/80",
  blocked: "bg-rose-50 text-rose-700 ring-rose-200/80",
  escalated: "bg-rose-50 text-rose-700 ring-rose-200/80",
  urgent: "bg-rose-50 text-rose-700 ring-rose-200/80",
  high: "bg-orange-50 text-orange-700 ring-orange-200/80",
  medium: "bg-amber-50 text-amber-700 ring-amber-200/80",
  low: "bg-slate-100 text-slate-600 ring-slate-200",
  open: "bg-sky-50 text-sky-700 ring-sky-200/80",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  scheduled: "bg-sky-50 text-sky-700 ring-sky-200/80",
  processing: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  reverted: "bg-violet-50 text-violet-700 ring-violet-200/80",
  drafted: "bg-sky-50 text-sky-700 ring-sky-200/80",
  positive: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  neutral: "bg-slate-100 text-slate-600 ring-slate-200",
  frustrated: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

const LABEL_MAP: Record<string, string> = {
  in_progress: "In Progress",
};

export function StatusBadge({ value, className }: { value: string; className?: string }) {
  const key = value.toLowerCase();
  const label = LABEL_MAP[key] || value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap",
        STYLE_MAP[key] || "bg-slate-100 text-slate-700 ring-slate-200",
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          key === "flagged" || key === "urgent" || key === "denied" || key === "blocked" || key === "escalated" || key === "frustrated"
            ? "bg-rose-500"
            : key === "overdue" || key === "high"
            ? "bg-orange-500"
            : key === "pending" || key === "medium"
            ? "bg-amber-500"
            : key === "paid" || key === "settled" || key === "resolved" || key === "executed" || key === "fulfilled" || key === "positive"
            ? "bg-emerald-500"
            : key === "approved" || key === "in_progress" || key === "processing"
            ? "bg-indigo-500"
            : key === "open" || key === "scheduled"
            ? "bg-sky-500"
            : key === "reverted"
            ? "bg-violet-500"
            : "bg-slate-400"
        )}
      />
      {label}
    </span>
  );
}
