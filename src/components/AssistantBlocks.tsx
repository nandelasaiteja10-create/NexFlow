"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AssistantAction,
  AssistantBlock,
  AuditEntry,
  ChartDataPoint,
  DuplicatePair,
  Invoice,
  LeaveRequest,
  PaymentRecord,
  PurchaseOrder,
  SupportTicket,
} from "@/types/nexflow";
import { useNexFlow } from "@/lib/store";
import { downloadTextFile, formatCurrency, todayISO } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { hasPermission } from "@/lib/rbac";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";

const CHART_COLORS = ["#4F46E5", "#7C3AED", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899"];

export function RichText({ text }: { text: string }) {
  // Minimal safe markdown renderer for **bold**, *italic*, and `code`
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return (
            <em key={idx} className="italic text-slate-700">
              {part.slice(1, -1)}
            </em>
          );
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code
              key={idx}
              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

export function ActionButtonRow({
  actions,
  onExecuted,
}: {
  actions: AssistantAction[];
  onExecuted?: () => void;
}) {
  const {
    state,
    approveInvoice,
    rejectInvoice,
    payInvoice,
    flagInvoice,
    approveLeave,
    rejectLeave,
    approvePO,
    rejectPO,
    resolveTicket,
    createPO,
    submitLeave,
    bulkApproveInvoices,
    switchRole,
    setActiveTab,
    pushToast,
  } = useNexFlow();

  const [doneIds, setDoneIds] = React.useState<Record<string, boolean>>({});

  const runAction = (act: AssistantAction) => {
    const p = act.payload;
    let ok = true;
    switch (act.type) {
      case "approve_invoice":
        ok = approveInvoice(String(p.id), "AI Assistant");
        break;
      case "reject_invoice":
        ok = rejectInvoice(String(p.id), "AI Assistant");
        break;
      case "pay_invoice":
        ok = payInvoice(String(p.id), "AI Assistant");
        break;
      case "flag_duplicate":
        ok = flagInvoice(String(p.id), "AI Assistant");
        break;
      case "approve_leave":
        ok = approveLeave(String(p.id), "AI Assistant");
        break;
      case "reject_leave":
        ok = rejectLeave(String(p.id), "AI Assistant");
        break;
      case "approve_po":
        ok = approvePO(String(p.id), "AI Assistant");
        break;
      case "reject_po":
        ok = rejectPO(String(p.id), "AI Assistant");
        break;
      case "resolve_ticket":
        ok = resolveTicket(String(p.id), undefined, "AI Assistant");
        break;
      case "send_ticket_reply":
        ok = resolveTicket(String(p.id), String(p.reply || ""), "AI Assistant");
        break;
      case "bulk_approve_invoices":
        ok = bulkApproveInvoices((p.ids as string[]) || [], "AI Assistant") > 0;
        break;
      case "create_po":
        createPO({
          vendor: String(p.vendor),
          item: String(p.item),
          quantity: Number(p.quantity),
          unitPrice: Number(p.unitPrice),
          total: Number(p.total),
          department: (p.department as PurchaseOrder["department"]) || "Operations",
        });
        break;
      case "submit_leave":
        submitLeave({
          type: (p.type as LeaveRequest["type"]) || "Annual",
          days: Number(p.days),
          startDate: String(p.startDate),
          endDate: String(p.endDate),
          reason: String(p.reason),
        });
        break;
      case "switch_role":
        switchRole(p.role as "admin" | "finance" | "employee");
        break;
      case "navigate":
        setActiveTab(p.tab as typeof state.notifications[number]["targetTab"]);
        break;
      case "download_md":
        downloadTextFile(String(p.filename || `nexflow-report-${todayISO()}.md`), String(p.content || ""), "text/markdown;charset=utf-8");
        pushToast("Report downloaded (.md)");
        return; // Allow repeated downloads
      case "download_csv": {
        const header = "ID,Vendor,Department,Amount,Tax,Total,Status,IssueDate,DueDate,PORef\n";
        const rows = state.invoices
          .map(
            (i) =>
              `${i.id},"${i.vendor}",${i.department},${i.amount},${i.tax},${i.total},${i.status},${i.issueDate},${i.dueDate},${i.poRef || ""}`
          )
          .join("\n");
        downloadTextFile(String(p.filename || `nexflow-invoices-${todayISO()}.csv`), header + rows, "text/csv;charset=utf-8");
        pushToast("Invoices exported (.csv)");
        return;
      }
    }
    if (ok) {
      setDoneIds((prev) => ({ ...prev, [act.id]: true }));
      onExecuted?.();
    }
  };

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {actions.map((act) => {
        const done = doneIds[act.id];
        return (
          <button
            key={act.id}
            disabled={done}
            onClick={() => runAction(act)}
            className={
              done
                ? "inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
                : act.variant === "primary"
                ? "inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                : act.variant === "danger"
                ? "inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700"
                : "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            }
          >
            {done && <Check className="h-3.5 w-3.5" />}
            {done ? `${act.label} — Done` : act.label}
          </button>
        );
      })}
    </div>
  );
}

export function AssistantBlockRenderer({ block }: { block: AssistantBlock }) {
  const {
    state,
    approveInvoice,
    payInvoice,
    rejectInvoice,
    flagInvoice,
    approveLeave,
    rejectLeave,
    approvePO,
    rejectPO,
    resolveTicket,
    setActiveTab,
    sendCommand,
  } = useNexFlow();

  const canApproveInv = hasPermission(state.currentUser.role, "invoice:approve");
  const canPayInv = hasPermission(state.currentUser.role, "invoice:pay");
  const canApproveLeave = hasPermission(state.currentUser.role, "leave:approve");
  const canApprovePO = hasPermission(state.currentUser.role, "po:approve");

  if (block.type === "kpis") {
    const d = block.data as {
      pendingInvoices: number;
      duplicates: number;
      pendingLeaves: number;
      urgentTickets: number;
    };
    const items = [
      {
        label: "Pending Invoices",
        value: d.pendingInvoices,
        accent: "text-indigo-700 bg-indigo-50 ring-indigo-200/70",
        cmd: "Show pending invoices",
      },
      {
        label: "Duplicates Blocked",
        value: d.duplicates,
        accent: "text-rose-700 bg-rose-50 ring-rose-200/70",
        cmd: "Detect duplicate invoices",
      },
      {
        label: "Leave Requests",
        value: d.pendingLeaves,
        accent: "text-amber-700 bg-amber-50 ring-amber-200/70",
        cmd: "Show pending leave requests",
      },
      {
        label: "High/Urgent Tickets",
        value: d.urgentTickets,
        accent: "text-sky-700 bg-sky-50 ring-sky-200/70",
        cmd: "Show urgent customer tickets",
      },
    ];
    return (
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {items.map((item) => (
          <GlassTiltCard
            key={item.label}
            tone="light"
            maxTilt={11}
            showOrb
            onClick={() => sendCommand(item.cmd)}
            radiusClass="rounded-xl"
            innerRadiusClass="rounded-[11px]"
            innerClassName="p-3"
          >
            <GlassDepthLayer depth={14}>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {item.label}
              </p>
            </GlassDepthLayer>
            <div className="mt-1.5 flex w-full items-center justify-between">
              <GlassDepthLayer depth={28}>
                <span className={`inline-flex rounded-lg px-2 py-0.5 text-lg font-bold ring-1 ring-inset ${item.accent}`}>
                  {item.value}
                </span>
              </GlassDepthLayer>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
            </div>
          </GlassTiltCard>
        ))}
      </div>
    );
  }

  if (block.type === "invoices_table") {
    const passed = (block.data.invoices as Invoice[]) || [];
    // Always sync status with live store so inline updates reflect immediately!
    const liveInvoices = passed.map((p) => state.invoices.find((s) => s.id === p.id) || p);
    return (
      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {block.title && (
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3.5 py-2">
            <span className="text-[11px] font-semibold text-slate-700">{block.title}</span>
            <button
              onClick={() => setActiveTab("invoices")}
              className="text-[11px] font-medium text-indigo-600 hover:underline"
            >
              Open Ledger →
            </button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3.5 py-2">ID</th>
                <th className="px-3.5 py-2">Vendor</th>
                <th className="px-3.5 py-2">Dept</th>
                <th className="px-3.5 py-2 text-right">Total</th>
                <th className="px-3.5 py-2">Status</th>
                <th className="px-3.5 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">{inv.id}</td>
                  <td className="max-w-[160px] truncate px-3.5 py-2.5 font-medium text-slate-800">
                    {inv.vendor}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">{inv.department}</td>
                  <td className="px-3.5 py-2.5 text-right font-semibold text-slate-900">
                    {formatCurrency(inv.total)}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <StatusBadge value={inv.status} />
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      {(inv.status === "pending" || inv.status === "overdue") && canApproveInv && (
                        <button
                          onClick={() => approveInvoice(inv.id, "AI Assistant")}
                          className="rounded-md bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Approve
                        </button>
                      )}
                      {inv.status === "approved" && canPayInv && (
                        <button
                          onClick={() => payInvoice(inv.id, "AI Assistant")}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <CreditCard className="h-3 w-3" />
                          Pay
                        </button>
                      )}
                      {inv.status === "flagged" && canApproveInv && (
                        <button
                          onClick={() => rejectInvoice(inv.id, "AI Assistant")}
                          className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (block.type === "duplicates") {
    const pairs = (block.data.pairs as DuplicatePair[]) || [];
    return (
      <div className="mt-3 space-y-2.5">
        {pairs.map((pair) => {
          const liveDup = state.invoices.find((i) => i.id === pair.duplicate.id) || pair.duplicate;
          return (
            <div
              key={`${pair.primary.id}-${pair.duplicate.id}`}
              className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <span className="text-xs font-bold text-rose-900">
                    {pair.primary.id} ↔ {pair.duplicate.id}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    {pair.similarity}% match
                  </span>
                </div>
                <span className="text-xs font-bold text-rose-800">
                  {formatCurrency(pair.duplicate.total)} at risk
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-rose-800/80">
                <strong>{pair.primary.vendor}</strong> · Matched on:{" "}
                {pair.matchedFields.join(", ")}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <StatusBadge value={liveDup.status} />
                <div className="flex gap-1.5">
                  {liveDup.status !== "flagged" && liveDup.status !== "rejected" && (
                    <button
                      onClick={() => flagInvoice(liveDup.id, "AI Assistant")}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                    >
                      Block Payment
                    </button>
                  )}
                  {liveDup.status !== "rejected" && canApproveInv && (
                    <button
                      onClick={() => rejectInvoice(liveDup.id, "AI Assistant")}
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Reject {liveDup.id}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (block.type === "leave_table") {
    const passed = (block.data.leaveRequests as LeaveRequest[]) || [];
    const live = passed.map((l) => state.leaveRequests.find((s) => s.id === l.id) || l);
    return (
      <div className="mt-3 space-y-2">
        {live.map((lv) => (
          <div
            key={lv.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-slate-500">{lv.id}</span>
                <span className="text-xs font-semibold text-slate-900">{lv.employeeName}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {lv.type} · {lv.days}d
                </span>
                <StatusBadge value={lv.status} />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {lv.startDate} → {lv.endDate} · {lv.department} · Balance: {lv.balanceRemaining}d
              </p>
              {lv.teamOverlap && (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                  <AlertTriangle className="h-3 w-3" />
                  {lv.teamOverlap}
                </p>
              )}
            </div>
            {lv.status === "pending" && canApproveLeave && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => approveLeave(lv.id, "AI Assistant")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3 w-3" /> Approve
                </button>
                <button
                  onClick={() => rejectLeave(lv.id, "AI Assistant")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (block.type === "po_table") {
    const passed = (block.data.purchaseOrders as PurchaseOrder[]) || [];
    const live = passed.map((p) => state.purchaseOrders.find((s) => s.id === p.id) || p);
    return (
      <div className="mt-3 space-y-2">
        {live.map((po) => (
          <div
            key={po.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-slate-500">{po.id}</span>
                <span className="text-xs font-semibold text-slate-900">{po.item}</span>
                <StatusBadge value={po.status} />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {po.vendor} · {po.department} · {formatCurrency(po.total)} · Budget left:{" "}
                {formatCurrency(po.budgetRemaining)}
              </p>
            </div>
            {po.status === "pending" && canApprovePO && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => approvePO(po.id, "AI Assistant")}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  Approve
                </button>
                <button
                  onClick={() => rejectPO(po.id, "AI Assistant")}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (block.type === "tickets_table") {
    const passed = (block.data.tickets as SupportTicket[]) || [];
    const showDraft = Boolean(block.data.showDraft);
    const live = passed.map((t) => state.tickets.find((s) => s.id === t.id) || t);
    return (
      <div className="mt-3 space-y-2.5">
        {live.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-slate-500">{t.id}</span>
                <span className="text-xs font-semibold text-slate-900">{t.subject}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <StatusBadge value={t.priority} />
                <StatusBadge value={t.sentiment} />
                <StatusBadge value={t.status} />
              </div>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {t.customer} ({t.company}) · {t.category}
              {t.status !== "resolved" && ` · SLA: ${t.slaMinutesLeft}m left`}
            </p>
            {(showDraft || live.length === 1) && (
              <div className="mt-2.5 rounded-lg border border-indigo-100 bg-indigo-50/60 p-2.5 text-[11.5px] leading-relaxed text-slate-700">
                <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-600">
                  <Sparkles className="h-3 w-3" /> AI Draft Reply ({t.aiConfidence}% confidence)
                </p>
                {t.aiDraftReply}
              </div>
            )}
            {t.status !== "resolved" && !showDraft && (
              <div className="mt-2 flex justify-end gap-1.5">
                <button
                  onClick={() => resolveTicket(t.id, t.aiDraftReply, "AI Assistant")}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  Send AI Reply &amp; Resolve
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (block.type === "payments_table") {
    const payments = (block.data.payments as PaymentRecord[]) || [];
    return (
      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3.5 py-2">Payment</th>
                <th className="px-3.5 py-2">Vendor</th>
                <th className="px-3.5 py-2">Method</th>
                <th className="px-3.5 py-2 text-right">Amount</th>
                <th className="px-3.5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-3.5 py-2 font-mono font-semibold text-slate-900">{p.id}</td>
                  <td className="px-3.5 py-2 text-slate-700">{p.vendor}</td>
                  <td className="px-3.5 py-2 text-slate-500">{p.method}</td>
                  <td className="px-3.5 py-2 text-right font-semibold">{formatCurrency(p.amount)}</td>
                  <td className="px-3.5 py-2">
                    <StatusBadge value={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (block.type === "audit_table") {
    const entries = (block.data.entries as AuditEntry[]) || [];
    return (
      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {entries.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">
                  {e.action}{" "}
                  <span className="font-normal text-slate-500">· {e.target}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  {e.actor} ({e.channel}) · {e.timestamp}
                </p>
              </div>
              <StatusBadge value={e.outcome} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "chart") {
    const points = (block.data.points as ChartDataPoint[]) || [];
    return (
      <div className="nf-ai-container mt-3 rounded-xl p-4">
        <p className="mb-3 text-xs font-semibold text-slate-800">{block.title}</p>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(val: number) => [formatCurrency(val), "Spend"]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  fontSize: 12,
                  boxShadow: "0 10px 25px -10px rgba(15,23,42,0.12)",
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
                {points.map((_, idx) => (
                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (block.type === "report") {
    const d = block.data as {
      totalSpend: number;
      overdueVal: number;
      dupSavings: number;
      duplicateCount: number;
      pendingApprovals: number;
      hoursSaved: number;
      tasksAutomated: number;
    };
    return (
      <div className="mt-3 rounded-xl border border-[#7C3AED]/25 bg-gradient-to-br from-[#2563EB]/[0.08] via-white/90 to-[#06B6D4]/[0.10] p-4 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            {block.title}
          </span>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
            AI Generated
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] uppercase text-slate-400">Valid Spend</p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">{formatCurrency(d.totalSpend)}</p>
          </div>
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] uppercase text-slate-400">Overdue</p>
            <p className="mt-0.5 text-sm font-bold text-orange-600">{formatCurrency(d.overdueVal)}</p>
          </div>
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] uppercase text-slate-400">Dupes Saved</p>
            <p className="mt-0.5 text-sm font-bold text-emerald-600">{formatCurrency(d.dupSavings)}</p>
          </div>
          <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] uppercase text-slate-400">Time Saved</p>
            <p className="mt-0.5 text-sm font-bold text-indigo-600">{d.hoursSaved} hrs</p>
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "confirmation") {
    const d = block.data;
    return (
      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
        <p className="font-semibold text-amber-900">{block.title}</p>
        {d.warning ? (
          <p className="mt-1 flex items-start gap-1.5 text-[11px] text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {String(d.warning)}
          </p>
        ) : null}
        {d.kind === "leave_draft" ? (
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-white p-2.5 text-[11px] ring-1 ring-amber-200/60">
            <div><span className="text-slate-400">Employee:</span> <strong>{String(d.employeeName)}</strong></div>
            <div><span className="text-slate-400">Type:</span> <strong>{String(d.type)} ({String(d.days)}d)</strong></div>
            <div><span className="text-slate-400">Dates:</span> {String(d.startDate)} → {String(d.endDate)}</div>
            <div><span className="text-slate-400">Dept:</span> {String(d.department)}</div>
          </div>
        ) : null}
        {d.kind === "po_draft" ? (
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-white p-2.5 text-[11px] ring-1 ring-amber-200/60">
            <div><span className="text-slate-400">Item:</span> <strong>{String(d.quantity)}× {String(d.item)}</strong></div>
            <div><span className="text-slate-400">Vendor:</span> <strong>{String(d.vendor)}</strong></div>
            <div><span className="text-slate-400">Total:</span> <strong className="text-indigo-700">{formatCurrency(Number(d.total))}</strong></div>
            <div><span className="text-slate-400">Dept:</span> {String(d.department)}</div>
          </div>
        ) : null}
      </div>
    );
  }

  if (block.type === "rbac_denied") {
    const d = block.data as {
      permission: string;
      actionDesc: string;
      currentRole: string;
      requiredRole: string;
    };
    return (
      <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-rose-900">
          <ShieldAlert className="h-4 w-4 text-rose-600" />
          {block.title}
        </div>
        <div className="mt-2 grid gap-1.5 rounded-lg bg-white p-2.5 text-[11px] ring-1 ring-rose-200/70 sm:grid-cols-2">
          <div><span className="text-slate-400">Blocked Permission:</span> <code className="font-mono text-rose-700">{d.permission}</code></div>
          <div><span className="text-slate-400">Current Role:</span> <strong>{d.currentRole}</strong></div>
          <div><span className="text-slate-400">Required Role:</span> <strong className="text-emerald-700">{d.requiredRole}</strong></div>
          <div className="flex items-center gap-1 text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> Logged to Audit Trail</div>
        </div>
      </div>
    );
  }

  if (block.type === "approvals_summary") {
    const d = block.data as {
      invoices: Invoice[];
      leaveRequests: LeaveRequest[];
      purchaseOrders: PurchaseOrder[];
    };
    const invs = d.invoices.map((i) => state.invoices.find((s) => s.id === i.id) || i).filter((i) => i.status === "pending" || i.status === "overdue");
    const lvs = d.leaveRequests.map((l) => state.leaveRequests.find((s) => s.id === l.id) || l).filter((l) => l.status === "pending");
    const pos = d.purchaseOrders.map((p) => state.purchaseOrders.find((s) => s.id === p.id) || p).filter((p) => p.status === "pending");

    if (!invs.length && !lvs.length && !pos.length) {
      return (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          All authorized approvals are cleared!
        </div>
      );
    }

    return (
      <div className="mt-3 space-y-2">
        {invs.map((inv) => (
          <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <div>
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">Invoice</span>{" "}
              <strong className="font-mono">{inv.id}</strong> · {inv.vendor} · <strong>{formatCurrency(inv.total)}</strong>
            </div>
            <button onClick={() => approveInvoice(inv.id, "AI Assistant")} className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700">Approve</button>
          </div>
        ))}
        {lvs.map((lv) => (
          <div key={lv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <div>
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">Leave</span>{" "}
              <strong className="font-mono">{lv.id}</strong> · {lv.employeeName} ({lv.days}d {lv.type})
              {lv.teamOverlap && <span className="ml-1 text-[10px] font-medium text-amber-600">⚠ overlap</span>}
            </div>
            <button onClick={() => approveLeave(lv.id, "AI Assistant")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700">Approve</button>
          </div>
        ))}
        {pos.map((po) => (
          <div key={po.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <div>
              <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">PO</span>{" "}
              <strong className="font-mono">{po.id}</strong> · {po.item} · <strong>{formatCurrency(po.total)}</strong>
            </div>
            <button onClick={() => approvePO(po.id, "AI Assistant")} className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700">Approve</button>
          </div>
        ))}
      </div>
    );
  }

  return null;
}
