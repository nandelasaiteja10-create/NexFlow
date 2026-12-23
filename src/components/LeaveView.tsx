"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Plus, Sparkles, X } from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { addDaysISO, todayISO } from "@/lib/utils";
import { LeaveType } from "@/types/nexflow";
import { StatusBadge } from "@/components/StatusBadge";

export function LeaveView() {
  const { state, approveLeave, rejectLeave, submitLeave } = useNexFlow();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<LeaveType>("Annual");
  const [startDate, setStartDate] = useState(addDaysISO(todayISO(), 5));
  const [days, setDays] = useState(2);
  const [reason, setReason] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLeave({
      type,
      days,
      startDate,
      endDate: addDaysISO(startDate, days - 1),
      reason: reason.trim() || `${type} leave request`,
    });
    setReason("");
    setShowForm(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Employee Leave Management</h2>
          <p className="text-xs text-slate-500">
            AI automatically validates balances and flags overlapping department absences
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" /> New Leave Request
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-indigo-200 bg-white p-5 shadow-card sm:grid-cols-4 animate-fade-up"
        >
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Leave Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LeaveType)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
            >
              <option>Annual</option>
              <option>Sick</option>
              <option>Personal</option>
              <option>Parental</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Days</label>
            <input
              type="number"
              min={1}
              max={14}
              value={days}
              onChange={(e) => setDays(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">Reason</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Family travel"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Submit Request
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-3">
        {state.leaveRequests.map((lv) => (
          <div
            key={lv.id}
            className="nf-glass-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-400">{lv.id}</span>
                <span className="text-sm font-bold text-slate-900">{lv.employeeName}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                  {lv.department}
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {lv.type} · {lv.days} day(s)
                </span>
                <StatusBadge value={lv.status} />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                <strong>Dates:</strong> {lv.startDate} → {lv.endDate} ·{" "}
                <strong>Reason:</strong> {lv.reason} ·{" "}
                <strong>Remaining balance:</strong> {lv.balanceRemaining}d
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1 text-slate-700 ring-1 ring-slate-200/80">
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  {lv.aiNote}
                </span>
                {lv.teamOverlap && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-800 ring-1 ring-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {lv.teamOverlap}
                  </span>
                )}
              </div>
            </div>

            {lv.status === "pending" && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => approveLeave(lv.id, "Manual UI")}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  onClick={() => rejectLeave(lv.id, "Manual UI")}
                  className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
