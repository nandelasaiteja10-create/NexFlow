"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  FileText,
  ShieldCheck,
  ShoppingCart,
  Workflow,
  X,
} from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { hasPermission } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";

const PIPELINE_STEPS = [
  { title: "Submitted", desc: "OCR / Email / Portal" },
  { title: "AI Verified", desc: "Extraction & Dedup" },
  { title: "Policy Check", desc: "Budget & RBAC Rules" },
  { title: "Manager Approval", desc: "Human-in-the-loop" },
  { title: "Executed", desc: "Paid & Audit Logged" },
];

export function ApprovalsView() {
  const {
    state,
    approveInvoice,
    rejectInvoice,
    approveLeave,
    rejectLeave,
    approvePO,
    rejectPO,
    sendCommand,
    setActiveTab,
  } = useNexFlow();

  const canInv = hasPermission(state.currentUser.role, "invoice:approve");
  const canLeave = hasPermission(state.currentUser.role, "leave:approve");
  const canPO = hasPermission(state.currentUser.role, "po:approve");

  const pendingInvoices = state.invoices.filter(
    (i) => i.status === "pending" || i.status === "overdue"
  );
  const pendingLeaves = state.leaveRequests.filter((l) => l.status === "pending");
  const pendingPOs = state.purchaseOrders.filter((p) => p.status === "pending");
  const total = pendingInvoices.length + pendingLeaves.length + pendingPOs.length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 lg:p-6">
      {/* Workflow Engine Pipeline Card */}
      <div className="nf-glass-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Workflow className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Automated Workflow Pipeline</h2>
              <p className="text-xs text-slate-500">
                Every business request traverses 5 automated validation &amp; audit stages
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setActiveTab("assistant");
              sendCommand("Bulk approve invoices under $10k");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask AI to Bulk Review
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {PIPELINE_STEPS.map((step, idx) => (
            <div key={step.title} className="relative flex items-center gap-2">
              <GlassTiltCard tone="light" maxTilt={10} showOrb className="w-full" innerClassName="p-3">
                <div className="flex w-full items-center justify-between">
                  <GlassDepthLayer depth={24}>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#7C3AED] text-[10px] font-bold text-white shadow-sm">
                      {idx + 1}
                    </span>
                  </GlassDepthLayer>
                  <GlassDepthLayer depth={28}>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  </GlassDepthLayer>
                </div>
                <GlassDepthLayer depth={20}>
                  <p className="mt-2 text-xs font-semibold text-slate-900">{step.title}</p>
                </GlassDepthLayer>
                <GlassDepthLayer depth={12}>
                  <p className="text-[10.5px] text-slate-500">{step.desc}</p>
                </GlassDepthLayer>
              </GlassTiltCard>
              {idx < PIPELINE_STEPS.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#7C3AED]/40 md:block" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Queue Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Invoices Pending</span>
            <FileText className="h-4 w-4 text-[#2563EB]" />
          </div>
          <GlassDepthLayer depth={24}>
            <p className="mt-2 text-2xl font-bold text-slate-900">{pendingInvoices.length}</p>
          </GlassDepthLayer>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {formatCurrency(pendingInvoices.reduce((s, i) => s + i.total, 0))} awaiting approval
          </p>
        </GlassTiltCard>
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Leave Requests</span>
            <CalendarDays className="h-4 w-4 text-amber-500" />
          </div>
          <GlassDepthLayer depth={24}>
            <p className="mt-2 text-2xl font-bold text-slate-900">{pendingLeaves.length}</p>
          </GlassDepthLayer>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {pendingLeaves.filter((l) => l.teamOverlap).length} overlap warning(s)
          </p>
        </GlassTiltCard>
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Purchase Orders</span>
            <ShoppingCart className="h-4 w-4 text-[#7C3AED]" />
          </div>
          <GlassDepthLayer depth={24}>
            <p className="mt-2 text-2xl font-bold text-slate-900">{pendingPOs.length}</p>
          </GlassDepthLayer>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {formatCurrency(pendingPOs.reduce((s, p) => s + p.total, 0))} committed
          </p>
        </GlassTiltCard>
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50/70 py-14 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          <p className="mt-3 text-sm font-bold text-emerald-900">Inbox Zero — All Approvals Cleared</p>
          <p className="mt-1 text-xs text-emerald-700">
            Every authorized workflow item has been processed and logged.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Invoices Section */}
          {pendingInvoices.length > 0 && (
            <div className="nf-glass-card rounded-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Invoice Approvals ({pendingInvoices.length})
                </h3>
                {!canInv && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-semibold text-rose-700">
                    Read-only for your role
                  </span>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {pendingInvoices.map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">{inv.id}</span>
                        <span className="text-sm font-semibold text-slate-800">{inv.vendor}</span>
                        <StatusBadge value={inv.status} />
                        {inv.total >= 10000 && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                            &gt; $10k Guardrail
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{inv.aiSummary}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">{formatCurrency(inv.total)}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => approveInvoice(inv.id, "Manual UI")}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => rejectInvoice(inv.id, "Manual UI")}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Leave Approvals */}
          {pendingLeaves.length > 0 && (
            <div className="nf-glass-card rounded-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Leave Requests ({pendingLeaves.length})
                </h3>
                {!canLeave && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-semibold text-rose-700">
                    Admin only
                  </span>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {pendingLeaves.map((lv) => (
                  <div key={lv.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">{lv.id}</span>
                        <span className="text-sm font-semibold text-slate-900">{lv.employeeName}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          {lv.type} · {lv.days}d ({lv.startDate} → {lv.endDate})
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{lv.aiNote}</p>
                      {lv.teamOverlap && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5" /> {lv.teamOverlap}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => approveLeave(lv.id, "Manual UI")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => rejectLeave(lv.id, "Manual UI")}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 hover:text-rose-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Purchase Orders */}
          {pendingPOs.length > 0 && (
            <div className="nf-glass-card rounded-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Purchase Order Approvals ({pendingPOs.length})
                </h3>
                {!canPO && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-semibold text-rose-700">
                    Finance/Admin only
                  </span>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {pendingPOs.map((po) => (
                  <div key={po.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">{po.id}</span>
                        <span className="text-sm font-semibold text-slate-900">
                          {po.quantity}× {po.item}
                        </span>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Risk: {po.aiRiskScore}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {po.vendor} · {po.department} · Requested by {po.requestedBy} · Budget remaining:{" "}
                        {formatCurrency(po.budgetRemaining)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">{formatCurrency(po.total)}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => approvePO(po.id, "Manual UI")}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => rejectPO(po.id, "Manual UI")}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-500 hover:bg-slate-50 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
