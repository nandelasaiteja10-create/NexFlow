"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Bot,
  ChevronDown,
  ChevronUp,
  Clock,
  FileScan,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { cn, detectDuplicates, formatCurrency } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/rbac";
import {
  ActionButtonRow,
  AssistantBlockRenderer,
  RichText,
} from "@/components/AssistantBlocks";
import { OcrScanModal } from "@/components/OcrScanModal";
import { StatusBadge } from "@/components/StatusBadge";

const PROMPT_LIBRARY = [
  {
    category: "Intelligence & Analytics",
    prompts: [
      "What needs my approval today?",
      "Detect duplicate invoices",
      "Generate an executive summary report",
      "Show department spend breakdown",
    ],
  },
  {
    category: "Execute Workflows",
    prompts: [
      "Approve INV-1042",
      "Approve INV-1046",
      "Bulk approve invoices under $10k",
      "Request 3 days of annual leave for family trip",
      "Create a PO for 4 monitors from TechGear for $2400",
    ],
  },
  {
    category: "Support & Audit",
    prompts: [
      "Show urgent customer tickets",
      "Draft reply for TKT-882",
      "Show overdue invoices",
      "Show audit log",
    ],
  },
];

export function AssistantView() {
  const { state, messages, sendCommand, isThinking, undoAction, switchRole } = useNexFlow();
  const [input, setInput] = useState("");
  const [expandedTrace, setExpandedTrace] = useState<Record<string, boolean>>({});
  const [ocrOpen, setOcrOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isThinking]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isThinking) return;
    sendCommand(input);
    setInput("");
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setInput("What needs my approval today?");
      return;
    }
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput(transcript);
        sendCommand(transcript);
        setInput("");
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const duplicatePairs = detectDuplicates(state.invoices);
  const dupSavings = duplicatePairs.reduce((s, p) => s + p.duplicate.total, 0);
  const pendingApprovals =
    state.invoices.filter((i) => i.status === "pending" || i.status === "overdue").length +
    state.leaveRequests.filter((l) => l.status === "pending").length +
    state.purchaseOrders.filter((p) => p.status === "pending").length;

  return (
    <div className="flex h-full flex-col lg:flex-row">
      {/* Main Chat Canvas */}
      <div className="ai-surface flex min-w-0 flex-1 flex-col">
        {/* Compact Executive KPI Strip */}
        <div className="grid grid-cols-2 gap-3 border-b border-[#7C3AED]/10 bg-white/55 px-4 py-3 backdrop-blur-md sm:grid-cols-4 lg:px-6">
          <div className="nf-glass-card flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB]/15 to-[#7C3AED]/15 text-[#2563EB]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                Time Saved
              </p>
              <p className="text-sm font-bold text-slate-900">{state.hoursSaved} hrs</p>
            </div>
          </div>
          <div className="nf-glass-card flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#7C3AED]/15 to-[#A855F7]/15 text-[#7C3AED]">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                Automated Tasks
              </p>
              <p className="text-sm font-bold text-slate-900">
                {state.tasksAutomated.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="nf-glass-card flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#06B6D4]/15 to-emerald-500/15 text-emerald-600">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                Dupes Prevented
              </p>
              <p className="text-sm font-bold text-emerald-700">{formatCurrency(dupSavings)}</p>
            </div>
          </div>
          <div className="nf-glass-card flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                Pending Actions
              </p>
              <p className="text-sm font-bold text-slate-900">{pendingApprovals} items</p>
            </div>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-5 lg:px-6">
          <div className="mx-auto max-w-4xl space-y-5">
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              const traceOpen = expandedTrace[msg.id] ?? false;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end animate-fade-up">
                    <div className="max-w-[82%] rounded-2xl rounded-tr-md bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] px-4 py-2.5 text-sm text-white shadow-glow">
                      <p>{msg.text}</p>
                      <p className="mt-1 text-right text-[10px] text-white/75">{msg.timestamp}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3 animate-fade-up">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] text-white shadow-glow">
                    <Bot className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="nf-ai-container rounded-2xl rounded-tl-md p-4">
                      {/* Header Meta */}
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">NexFlow AI</span>
                          {msg.rbacStatus === "allowed" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <ShieldCheck className="h-3 w-3" /> Authorized
                            </span>
                          )}
                          {msg.rbacStatus === "denied" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                              <ShieldAlert className="h-3 w-3" /> RBAC Blocked
                            </span>
                          )}
                          {msg.confidence ? (
                            <span className="text-[10px] text-slate-400">
                              {msg.confidence}% conf.
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                      </div>

                      {/* Message Prose */}
                      <p className="text-[13.5px] leading-relaxed text-slate-700">
                        <RichText text={msg.text} />
                      </p>

                      {/* Collapsible Reasoning Trace */}
                      {msg.trace && msg.trace.length > 0 && (
                        <div className="mt-2.5">
                          <button
                            onClick={() =>
                              setExpandedTrace((prev) => ({ ...prev, [msg.id]: !traceOpen }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-indigo-600"
                          >
                            <Sparkles className="h-3 w-3" />
                            {traceOpen ? "Hide AI Execution Trace" : "Inspect AI Reasoning Trace"}
                            {traceOpen ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                          {traceOpen && (
                            <div className="mt-2 grid gap-1.5 rounded-xl border border-slate-100 bg-slate-50/90 p-2.5 font-mono text-[11px] sm:grid-cols-2">
                              {msg.trace.map((t, i) => (
                                <div key={i} className="flex items-center justify-between gap-2 rounded bg-white px-2.5 py-1 ring-1 ring-slate-200/70">
                                  <span className="text-slate-400">{t.label}</span>
                                  <span
                                    className={cn(
                                      "truncate font-semibold",
                                      t.status === "ok"
                                        ? "text-emerald-700"
                                        : t.status === "denied"
                                        ? "text-rose-700"
                                        : t.status === "warn"
                                        ? "text-amber-700"
                                        : "text-indigo-700"
                                    )}
                                  >
                                    {t.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Embedded Generative Blocks */}
                      {msg.blocks?.map((block, idx) => (
                        <AssistantBlockRenderer key={idx} block={block} />
                      ))}

                      {/* Action Buttons */}
                      {msg.actions && msg.actions.length > 0 && (
                        <ActionButtonRow actions={msg.actions} />
                      )}

                      {/* Undo Option */}
                      {msg.undoSnapshot && (
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                          <span className="text-slate-500">
                            {msg.undone ? (
                              <em className="text-violet-600">Action reverted to previous status.</em>
                            ) : (
                              <>Executed: <strong>{msg.undoSnapshot.label}</strong></>
                            )}
                          </span>
                          {!msg.undone && (
                            <button
                              onClick={() => undoAction(msg.id)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-indigo-600 hover:bg-indigo-50"
                            >
                              <RotateCcw className="h-3 w-3" /> Undo
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Follow-up Suggestion Chips */}
                    {msg.followUps && msg.followUps.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.followUps.map((f) => (
                          <button
                            key={f}
                            onClick={() => sendCommand(f)}
                            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-start gap-3 animate-fade-up">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 shadow-card">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:240ms]" />
                  </div>
                  Parsing intent, verifying RBAC &amp; querying live workflows…
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>

        {/* Sticky Input Composer */}
        <div className="border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-sm lg:px-6">
          <div className="mx-auto max-w-4xl">
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-1.5 shadow-sm transition focus-within:border-indigo-400 focus-within:bg-white focus-within:shadow-glow"
            >
              <button
                type="button"
                onClick={() => setOcrOpen(true)}
                title="Scan Invoice with OCR"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
              >
                <FileScan className="h-4 w-4" />
              </button>

              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask NexFlow AI as ${ROLE_LABELS[state.currentUser.role].label}… (e.g. "Approve INV-1042" or "Detect duplicates")`}
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <button
                type="button"
                onClick={toggleVoice}
                title="Voice Command"
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition",
                  listening
                    ? "bg-rose-100 text-rose-600 animate-pulse"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                )}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className="nf-btn-gradient inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Run</span>
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-400">
              <span>
                Offline NLP + Client-side OCR · All actions logged to immutable Audit Trail
              </span>
              <span className="hidden sm:inline">Press Ctrl+K anywhere</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Context Rail (xl screens) */}
      <aside className="hidden w-80 shrink-0 flex-col border-l border-[#7C3AED]/12 bg-white/70 backdrop-blur-xl xl:flex">
        <div className="border-b border-slate-100 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Prompt Library
            </h3>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              1-Click Demo
            </span>
          </div>
          <div className="mt-3 space-y-3.5">
            {PROMPT_LIBRARY.map((group) => (
              <div key={group.category}>
                <p className="mb-1.5 text-[10px] font-semibold text-slate-400">{group.category}</p>
                <div className="flex flex-col gap-1">
                  {group.prompts.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendCommand(p)}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-left text-[11.5px] text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RBAC Quick Tester */}
        <div className="border-b border-slate-100 bg-slate-50/60 p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Security Demo (RBAC)
          </p>
          <p className="mt-1 text-[11px] leading-snug text-slate-500">
            Switch to <strong>Employee</strong> and try approving an invoice to see real-time AI guardrails block &amp; log it.
          </p>
          <div className="mt-2.5 flex gap-1.5">
            <button
              onClick={() => switchRole("employee")}
              className={cn(
                "flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition",
                state.currentUser.role === "employee"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50"
              )}
            >
              {state.currentUser.role === "employee" ? "Employee Active" : "Test Employee"}
            </button>
            <button
              onClick={() => switchRole("admin")}
              className={cn(
                "flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition",
                state.currentUser.role === "admin"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              {state.currentUser.role === "admin" ? "Admin Active" : "Back to Admin"}
            </button>
          </div>
        </div>

        {/* Live Audit Stream */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Recent Activity
          </h3>
          <div className="space-y-2.5">
            {state.auditLog.slice(0, 6).map((entry) => (
              <div key={entry.id} className="rounded-lg border border-slate-100 bg-slate-50/50 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-slate-800">
                    {entry.action}
                  </span>
                  <StatusBadge value={entry.outcome} />
                </div>
                <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                  {entry.target} · {entry.actor}
                </p>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <OcrScanModal open={ocrOpen} onClose={() => setOcrOpen(false)} />
    </div>
  );
}
