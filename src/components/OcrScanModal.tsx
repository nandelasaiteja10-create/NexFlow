"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileScan,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { SAMPLE_DUPLICATE_OCR, SAMPLE_OCR_INVOICE } from "@/data/seed";
import { parseInvoiceOcr, OcrParseResult } from "@/lib/ocr-parser";
import { useNexFlow } from "@/lib/store";
import { formatCurrency, nowTimeLabel, uid } from "@/lib/utils";
import { Invoice } from "@/types/nexflow";

export function OcrScanModal({
  open,
  onClose,
  sendToChat = true,
}: {
  open: boolean;
  onClose: () => void;
  sendToChat?: boolean;
}) {
  const { state, addInvoice, injectAssistantMessage, setActiveTab } = useNexFlow();
  const [rawText, setRawText] = useState(SAMPLE_OCR_INVOICE);
  const [parsed, setParsed] = useState<OcrParseResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const runScan = (textToScan = rawText) => {
    if (!textToScan.trim()) return;
    setScanning(true);
    setParsed(null);
    setTimeout(() => {
      const result = parseInvoiceOcr(textToScan, state.invoices);
      setParsed(result);
      setScanning(false);
    }, 450);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      setRawText(content);
      runScan(content);
    };
    reader.readAsText(file);
  };

  const handleCommit = () => {
    if (!parsed) return;
    const invoice: Invoice = {
      ...parsed.draft,
      status: parsed.duplicateMatch ? "flagged" : "pending",
      source: "ocr_upload",
    };
    addInvoice(invoice, "OCR Engine");

    if (sendToChat) {
      injectAssistantMessage(
        {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: state.currentUser.role,
          intent: "ocr_extract_invoice",
          confidence: parsed.draft.ocrConfidence,
          rbacStatus: "allowed",
          text: parsed.duplicateMatch
            ? `OCR extracted **${invoice.id}** from **${invoice.vendor}** (${formatCurrency(invoice.total)}), **AND automatically flagged it as a duplicate** of **${parsed.duplicateMatch.invoiceId}** (${parsed.duplicateMatch.similarity}% similarity). Payment is blocked.`
            : `OCR extracted **${invoice.id}** from **${invoice.vendor}** (**${formatCurrency(invoice.total)}**, ${invoice.lineItems.length} line item(s)) with **${invoice.ocrConfidence}% confidence** and queued it for approval.`,
          trace: [
            { label: "OCR Engine", value: `${parsed.extractedFields} structured fields extracted`, status: "ok" },
            { label: "Confidence", value: `${invoice.ocrConfidence}%`, status: "info" },
            {
              label: "Duplicate Check",
              value: parsed.duplicateMatch
                ? `BLOCKED (${parsed.duplicateMatch.similarity}% match)`
                : "Clean — no duplicate found",
              status: parsed.duplicateMatch ? "warn" : "ok",
            },
          ],
          blocks: [
            {
              type: "invoices_table",
              title: parsed.duplicateMatch ? "Quarantined Duplicate Invoice" : "Newly Extracted Invoice",
              data: { invoices: [invoice] },
            },
          ],
          followUps: parsed.duplicateMatch
            ? ["Detect duplicate invoices", `Reject ${invoice.id}`]
            : [`Approve ${invoice.id}`, "Show pending invoices"],
        },
        `Scanned invoice document: ${invoice.vendor} (${formatCurrency(invoice.total)})`
      );
      setActiveTab("assistant");
    }
    setParsed(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI Invoice OCR Scanner"
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated animate-fade-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <FileScan className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">AI Invoice OCR Scanner</h2>
              <p className="text-xs text-slate-500">
                Real client-side extraction + instant fuzzy duplicate detection (offline-ready)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid gap-5 p-6 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Raw Invoice Text
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setRawText(SAMPLE_OCR_INVOICE);
                    setParsed(null);
                  }}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                >
                  Clean Sample
                </button>
                <button
                  onClick={() => {
                    setRawText(SAMPLE_DUPLICATE_OCR);
                    setParsed(null);
                  }}
                  className="rounded-md bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                >
                  Duplicate Sample
                </button>
              </div>
            </div>

            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={11}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 font-mono text-[11.5px] leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="Paste invoice text here..."
            />

            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.csv,.json,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <button
                onClick={() => runScan()}
                disabled={scanning || !rawText.trim()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {scanning ? "Extracting fields..." : "Extract & Check Duplicates"}
              </button>
            </div>
          </div>

          {/* Right Preview */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Extracted Preview
              </span>
              {parsed && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  {parsed.draft.ocrConfidence}% OCR Conf.
                </span>
              )}
            </div>

            {!parsed && !scanning && (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-slate-400">
                <FileScan className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-xs font-medium text-slate-500">
                  Click &ldquo;Extract &amp; Check Duplicates&rdquo;
                </p>
                <p className="mt-1 max-w-[200px] text-[11px]">
                  Try the Duplicate Sample to watch NexFlow block double-billing automatically.
                </p>
              </div>
            )}

            {scanning && (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-indigo-600">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                <p className="text-xs font-medium">Parsing line items &amp; checking ledger…</p>
              </div>
            )}

            {parsed && (
              <div className="flex flex-1 flex-col gap-3">
                {parsed.duplicateMatch ? (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div className="text-xs">
                      <p className="font-semibold">
                        Duplicate Detected ({parsed.duplicateMatch.similarity}% Match)
                      </p>
                      <p className="mt-0.5 text-[11px] text-rose-700">
                        Matches <strong>{parsed.duplicateMatch.invoiceId}</strong> ·{" "}
                        {parsed.duplicateMatch.reasons.join(", ")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Clean invoice — zero duplicates found in ledger.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="col-span-2 rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <p className="text-[10px] uppercase text-slate-400">Vendor</p>
                    <p className="font-semibold text-slate-900">{parsed.draft.vendor}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <p className="text-[10px] uppercase text-slate-400">Invoice #</p>
                    <p className="font-mono font-semibold text-slate-900">{parsed.draft.id}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <p className="text-[10px] uppercase text-slate-400">Department</p>
                    <p className="font-medium text-slate-800">{parsed.draft.department}</p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <p className="text-[10px] uppercase text-slate-400">PO Ref</p>
                    <p className="font-mono font-medium text-slate-800">
                      {parsed.draft.poRef || "—"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50/70 p-2.5 ring-1 ring-indigo-200">
                    <p className="text-[10px] uppercase text-indigo-500">Total Due</p>
                    <p className="text-sm font-bold text-indigo-700">
                      {formatCurrency(parsed.draft.total)}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <p className="text-[10px] uppercase text-slate-400">Issue → Due Date</p>
                    <p className="whitespace-nowrap font-mono text-[11px] font-medium text-slate-800">
                      {parsed.draft.issueDate} → {parsed.draft.dueDate}
                    </p>
                  </div>
                </div>

                <div className="mt-auto pt-2">
                  <button
                    onClick={handleCommit}
                    className={`w-full rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm ${
                      parsed.duplicateMatch
                        ? "bg-rose-600 hover:bg-rose-700"
                        : "bg-slate-900 hover:bg-slate-800"
                    }`}
                  >
                    {parsed.duplicateMatch
                      ? "Quarantine as Flagged Duplicate"
                      : "Ingest & Queue for Approval"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
