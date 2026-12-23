"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CreditCard,
  Download,
  FileScan,
  Search,
} from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { detectDuplicates, downloadTextFile, formatCurrency, todayISO } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { OcrScanModal } from "@/components/OcrScanModal";
import { InvoiceStatus } from "@/types/nexflow";

const FILTER_TABS: ("all" | InvoiceStatus)[] = [
  "all",
  "pending",
  "overdue",
  "flagged",
  "approved",
  "paid",
];

export function InvoicesView() {
  const { state, approveInvoice, payInvoice, rejectInvoice, pushToast } = useNexFlow();
  const [filter, setFilter] = useState<"all" | InvoiceStatus>("all");
  const [search, setSearch] = useState("");
  const [ocrOpen, setOcrOpen] = useState(false);

  const duplicates = detectDuplicates(state.invoices);
  const dupSavings = duplicates.reduce((s, d) => s + d.duplicate.total, 0);

  const filtered = state.invoices.filter((inv) => {
    const matchStatus = filter === "all" || inv.status === filter;
    const matchQuery =
      !search.trim() ||
      `${inv.id} ${inv.vendor} ${inv.department} ${inv.poRef || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchStatus && matchQuery;
  });

  const exportCsv = () => {
    const header = "ID,Vendor,Department,Amount,Tax,Total,Status,IssueDate,DueDate,PORef,OCRConfidence\n";
    const rows = state.invoices
      .map(
        (i) =>
          `${i.id},"${i.vendor}",${i.department},${i.amount},${i.tax},${i.total},${i.status},${i.issueDate},${i.dueDate},${i.poRef || ""},${i.ocrConfidence}`
      )
      .join("\n");
    downloadTextFile(`nexflow-invoices-${todayISO()}.csv`, header + rows, "text/csv;charset=utf-8");
    pushToast("Exported invoices CSV");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      {/* Duplicate Alert Banner */}
      {duplicates.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="text-sm font-bold text-rose-900">
                {duplicates.length} Duplicate Invoice Pair(s) Blocked — {formatCurrency(dupSavings)} Protected
              </p>
              <p className="text-xs text-rose-700">
                {duplicates.map((d) => `${d.duplicate.id} ↔ ${d.primary.id} (${d.similarity}%)`).join(" · ")}
              </p>
            </div>
          </div>
          <button
            onClick={() => setFilter("flagged")}
            className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Review Flagged
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-card">
          {FILTER_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                filter === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor or ID…"
              className="rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            onClick={() => setOcrOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <FileScan className="h-3.5 w-3.5" /> Scan Invoice OCR
          </button>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="nf-glass-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Vendor &amp; Summary</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">OCR Conf.</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 align-top">
                    <p className="font-mono font-bold text-slate-900">{inv.id}</p>
                    <p className="text-[10.5px] text-slate-400">{inv.issueDate}</p>
                  </td>
                  <td className="max-w-xs px-4 py-3.5 align-top">
                    <p className="font-semibold text-slate-900">{inv.vendor}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{inv.aiSummary}</p>
                  </td>
                  <td className="px-4 py-3.5 align-top text-slate-600">{inv.department}</td>
                  <td className="px-4 py-3.5 align-top">
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                      {inv.ocrConfidence}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right align-top font-bold text-slate-900">
                    {formatCurrency(inv.total)}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <StatusBadge value={inv.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right align-top">
                    <div className="inline-flex gap-1.5">
                      {(inv.status === "pending" || inv.status === "overdue") && (
                        <button
                          onClick={() => approveInvoice(inv.id, "Manual UI")}
                          className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Approve
                        </button>
                      )}
                      {inv.status === "approved" && (
                        <button
                          onClick={() => payInvoice(inv.id, "Manual UI")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <CreditCard className="h-3 w-3" /> Pay
                        </button>
                      )}
                      {inv.status === "flagged" && (
                        <button
                          onClick={() => rejectInvoice(inv.id, "Manual UI")}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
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

      {/* Payment Ledger */}
      <div className="nf-glass-card rounded-2xl">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Payment Tracking Ledger ({state.payments.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Ref ID</th>
                <th className="px-4 py-2.5">Invoice</th>
                <th className="px-4 py-2.5">Vendor</th>
                <th className="px-4 py-2.5">Rail</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-800">{p.reference}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{p.invoiceId}</td>
                  <td className="px-4 py-2.5 text-slate-700">{p.vendor}</td>
                  <td className="px-4 py-2.5 text-slate-500">{p.method}</td>
                  <td className="px-4 py-2.5 text-slate-500">{p.date}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(p.amount)}</td>
                  <td className="px-4 py-2.5">
                    <StatusBadge value={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <OcrScanModal open={ocrOpen} onClose={() => setOcrOpen(false)} sendToChat={false} />
    </div>
  );
}
