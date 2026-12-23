"use client";

import React, { useState } from "react";
import { Clock, Send, Sparkles } from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { StatusBadge } from "@/components/StatusBadge";

export function SupportView() {
  const { state, resolveTicket } = useNexFlow();
  const [selectedId, setSelectedId] = useState(state.tickets[0]?.id || "");
  const selected = state.tickets.find((t) => t.id === selectedId) || state.tickets[0];
  const [draft, setDraft] = useState(selected?.aiDraftReply || "");

  const handleSelect = (id: string) => {
    setSelectedId(id);
    const t = state.tickets.find((x) => x.id === id);
    setDraft(t?.aiDraftReply || "");
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-5 p-4 lg:grid-cols-12 lg:p-6">
      {/* Queue List */}
      <div className="space-y-2.5 lg:col-span-5">
        {state.tickets.map((t) => {
          const active = t.id === selected?.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelect(t.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-indigo-400 bg-white shadow-glow"
                  : "border-slate-200 bg-white shadow-card hover:border-indigo-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-slate-400">{t.id}</span>
                <div className="flex items-center gap-1.5">
                  <StatusBadge value={t.priority} />
                  <StatusBadge value={t.status} />
                </div>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">{t.subject}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  {t.customer} · <strong>{t.company}</strong>
                </span>
                {t.status !== "resolved" && (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <Clock className="h-3 w-3" /> {t.slaMinutesLeft}m SLA
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Ticket Detail & AI Draft Composer */}
      {selected && (
        <div className="nf-glass-card flex flex-col rounded-2xl p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-400">{selected.id}</span>
                <StatusBadge value={selected.sentiment} />
                <StatusBadge value={selected.priority} />
                <StatusBadge value={selected.status} />
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">{selected.subject}</h3>
              <p className="text-xs text-slate-500">
                {selected.customer} ({selected.email}) · {selected.company} · {selected.category}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Customer Message · {selected.createdAt}
            </p>
            {selected.message}
          </div>

          <div className="mt-4 flex-1">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Suggested Response ({selected.aiConfidence}% confidence)
              </span>
              {selected.status !== "resolved" && (
                <button
                  onClick={() => setDraft(selected.aiDraftReply)}
                  className="text-[11px] font-medium text-slate-500 hover:text-indigo-600"
                >
                  Reset to AI Draft
                </button>
              )}
            </div>

            {selected.status === "resolved" ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <p className="font-semibold">Resolved by {selected.resolvedBy}</p>
                <p className="mt-1 text-emerald-800">{selected.lastReply}</p>
              </div>
            ) : (
              <>
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={6}
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 p-3.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => resolveTicket(selected.id, draft, "Manual UI")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    <Send className="h-3.5 w-3.5" /> Send Reply &amp; Resolve Ticket
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
