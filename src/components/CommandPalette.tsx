"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarClock,
  Command,
  FileScan,
  FileText,
  LifeBuoy,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { NavTab } from "@/types/nexflow";

const QUICK_COMMANDS = [
  { label: "What needs my approval today?", group: "AI Commands", icon: Bot },
  { label: "Detect duplicate invoices", group: "AI Commands", icon: ShieldAlert },
  { label: "Generate an executive summary report", group: "AI Commands", icon: BarChart3 },
  { label: "Show overdue invoices", group: "AI Commands", icon: FileText },
  { label: "Approve INV-1042", group: "AI Commands", icon: Sparkles },
  { label: "Draft reply for TKT-882", group: "AI Commands", icon: LifeBuoy },
  { label: "Request 3 days of annual leave for family trip", group: "AI Commands", icon: CalendarClock },
  { label: "Create a PO for 4 monitors from TechGear for $2400", group: "AI Commands", icon: ShoppingCart },
];

const NAV_ITEMS: { tab: NavTab; label: string }[] = [
  { tab: "overview", label: "Go to Executive Overview Dashboard" },
  { tab: "assistant", label: "Go to AI Business Assistant" },
  { tab: "approvals", label: "Go to Approvals & Workflows" },
  { tab: "invoices", label: "Go to Invoices & Payments" },
  { tab: "leave", label: "Go to People & Leave" },
  { tab: "support", label: "Go to Customer Support" },
  { tab: "purchase-orders", label: "Go to Purchase Orders" },
  { tab: "reports", label: "Go to Reports & Audit Log" },
];

export function CommandPalette({ onOpenOcr }: { onOpenOcr: () => void }) {
  const { commandPaletteOpen, setCommandPaletteOpen, sendCommand, setActiveTab } = useNexFlow();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === "Escape" && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setQuery("");
    }
  }, [commandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const q = query.trim().toLowerCase();
  const filteredCommands = QUICK_COMMANDS.filter((c) => !q || c.label.toLowerCase().includes(q));
  const filteredNav = NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q));

  const runPrompt = (text: string) => {
    setCommandPaletteOpen(false);
    setActiveTab("assistant");
    sendCommand(text);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) runPrompt(query.trim());
          }}
          className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5"
        >
          <Sparkles className="h-5 w-5 text-indigo-600" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask NexFlow AI anything or jump to a workflow…"
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            ESC
          </kbd>
        </form>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {query.trim() && (
            <button
              onClick={() => runPrompt(query.trim())}
              className="mb-2 flex w-full items-center justify-between rounded-xl bg-indigo-50 px-3 py-2.5 text-left text-sm font-medium text-indigo-700 hover:bg-indigo-100"
            >
              <span className="flex items-center gap-2">
                <Bot className="h-4 w-4" />
                Run AI command: &ldquo;{query.trim()}&rdquo;
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={() => {
              setCommandPaletteOpen(false);
              onOpenOcr();
            }}
            className="mb-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
          >
            <FileScan className="h-4 w-4 text-emerald-600" />
            <span className="font-medium">Scan Invoice with AI OCR</span>
            <span className="ml-auto rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              OCR
            </span>
          </button>

          {filteredCommands.length > 0 && (
            <div className="mb-2">
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Natural-Language Commands
              </p>
              {filteredCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.label}
                    onClick={() => runPrompt(cmd.label)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <Icon className="h-4 w-4 text-indigo-500" />
                    <span className="flex-1 truncate">{cmd.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  </button>
                );
              })}
            </div>
          )}

          {filteredNav.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Navigate
              </p>
              {filteredNav.map((n) => (
                <button
                  key={n.tab}
                  onClick={() => {
                    setActiveTab(n.tab);
                    setCommandPaletteOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Command className="h-3.5 w-3.5 text-slate-400" />
                  <span>{n.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
