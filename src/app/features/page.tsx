"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarDays,
  CheckCircle2,
  FileScan,
  LifeBuoy,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Workflow,
} from "lucide-react";
import { AmbientGradientBg } from "@/components/AmbientGradientBg";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";
import { Floating3DIcon } from "@/components/glass/Floating3DIcon";
import { PublicFooter, PublicNav } from "@/components/PublicNav";

type Category = "All" | "AI & Automation" | "Finance" | "Operations" | "Governance";

const FEATURES: {
  id: string;
  category: Exclude<Category, "All">;
  title: string;
  description: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: "ai-assistant",
    category: "AI & Automation",
    title: "Natural-Language AI Business Assistant",
    description:
      "Interact with company data using plain English or voice commands. Inspect the full reasoning trace, entities extracted, and RBAC permission check behind every response.",
    highlights: ["Voice input (Web Speech API)", "Undoable workflow actions", "Ctrl+K global palette"],
    icon: Bot,
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-200",
  },
  {
    id: "ocr-engine",
    category: "Finance",
    title: "AI Invoice OCR & Line-Item Extraction",
    description:
      "Paste or upload raw invoice documents to extract vendor, invoice number, PO references, taxes, dates, and totals with automated confidence scoring.",
    highlights: ["File upload (.txt/.csv/.json)", "PO auto-matching", "One-click ledger ingestion"],
    icon: FileScan,
    accent: "bg-cyan-50 text-cyan-600 ring-cyan-200",
  },
  {
    id: "duplicate-guard",
    category: "Finance",
    title: "ML Duplicate Invoice Prevention",
    description:
      "Weighted Levenshtein vendor similarity, exact total checks, PO matching, and date-window scoring catch accidental double billing before funds move.",
    highlights: ["99.5% catch rate", "Automatic payment hold", "Side-by-side pair comparison"],
    icon: ShieldAlert,
    accent: "bg-rose-50 text-rose-600 ring-rose-200",
  },
  {
    id: "approvals",
    category: "Operations",
    title: "Unified Cross-Dept Approval Flows",
    description:
      "Centralized 5-stage pipeline covering Invoices, Leave Requests, and Purchase Orders with automated >$10,000 dual-check confirmation guardrails.",
    highlights: ["Bulk approve safe items", "Policy threshold holds", "Live SLA tracking"],
    icon: Workflow,
    accent: "bg-violet-50 text-violet-600 ring-violet-200",
  },
  {
    id: "leave-ai",
    category: "Operations",
    title: "Smart HR Leave & Overlap Detection",
    description:
      "Employees submit leave requests via form or natural language. AI validates remaining balances and warns managers about overlapping department absences.",
    highlights: ["Balance auto-validation", "Conflict & overlap alerts", "Instant approve/reject"],
    icon: CalendarDays,
    accent: "bg-amber-50 text-amber-600 ring-amber-200",
  },
  {
    id: "support-triage",
    category: "AI & Automation",
    title: "Customer Support Sentiment Triage",
    description:
      "Automatically tags tickets by category, priority, and customer sentiment, tracks SLA countdowns, and writes editable AI draft replies for one-click resolution.",
    highlights: ["Sentiment classification", "Escalated SLA badges", "AI reply composer"],
    icon: LifeBuoy,
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-200",
  },
  {
    id: "procurement",
    category: "Finance",
    title: "Purchase Orders & Budget Checks",
    description:
      "Raise POs from the UI or natural-language commands with remaining department budget visibility and automated vendor risk scoring.",
    highlights: ["Instant PO creation", "Budget impact checks", "Risk level badges"],
    icon: ShoppingCart,
    accent: "bg-sky-50 text-sky-600 ring-sky-200",
  },
  {
    id: "reports",
    category: "Governance",
    title: "Executive Analytics & Exportable Reports",
    description:
      "Interactive Recharts visualizations (area trends, department bar charts, status donut charts) with real-time filtering and .csv / .md exports.",
    highlights: ["Interactive chart filtering", "CSV & Markdown downloads", "Live KPI tracking"],
    icon: BarChart3,
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-200",
  },
  {
    id: "rbac-audit",
    category: "Governance",
    title: "RBAC Security & Immutable Audit Log",
    description:
      "Strict Admin, Finance Manager, and Employee permission matrices paired with Supabase PostgreSQL Row Level Security and full action history.",
    highlights: ["Supabase RLS policies", "Blocked attempt logging", "Searchable audit trail"],
    icon: ShieldCheck,
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-200",
  },
];

const CATEGORIES: Category[] = ["All", "AI & Automation", "Finance", "Operations", "Governance"];

export default function FeaturesPage() {
  const [category, setCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");

  const filtered = FEATURES.filter((f) => {
    const matchCat = category === "All" || f.category === category;
    const matchQ =
      !query.trim() ||
      `${f.title} ${f.description} ${f.highlights.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="min-h-screen bg-[#080B1F] text-slate-100">
      <PublicNav />

      <AmbientGradientBg variant="dark" className="py-16 sm:py-20">
        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/30 bg-[#06B6D4]/12 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" /> Complete Automation Suite
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Every Feature Needed to Run{" "}
            <span className="gradient-text">Autonomous Operations</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
            Filter and search all 9 interactive NexFlow AI modules built for real-time business
            productivity, compliance, and speed.
          </p>
        </div>
      </AmbientGradientBg>

      <section className="nf-mesh-light py-14 text-slate-900 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Interactive Search & Category Filter */}
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="nf-glass-card flex flex-wrap gap-1.5 rounded-2xl p-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    category === cat
                      ? "nf-nav-active text-white"
                      : "text-slate-600 hover:bg-[#2563EB]/10 hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative sm:w-72">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search features…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-xs shadow-card focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
              No features match &ldquo;{query}&rdquo;. Try clearing your filter.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <GlassTiltCard
                    key={feat.id}
                    tone="light"
                    maxTilt={11}
                    showOrb
                    style={{ animationDelay: `${idx * 50}ms` }}
                    className="animate-fade-up"
                    innerClassName="p-6"
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <Floating3DIcon
                        depth={38}
                        className={`h-11 w-11 rounded-xl ring-1 ring-inset ${feat.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </Floating3DIcon>
                      <GlassDepthLayer depth={28}>
                        <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-[#7C3AED]/15">
                          {feat.category}
                        </span>
                      </GlassDepthLayer>
                    </div>
                    <GlassDepthLayer depth={22}>
                      <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                    </GlassDepthLayer>
                    <GlassDepthLayer depth={12} className="flex-1">
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {feat.description}
                      </p>
                    </GlassDepthLayer>
                    <GlassDepthLayer depth={16}>
                      <ul className="mt-4 space-y-1.5 border-t border-slate-200/70 pt-3.5 text-[11.5px] text-slate-700">
                        {feat.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-2">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </GlassDepthLayer>
                  </GlassTiltCard>
                );
              })}
            </div>
          )}

          {/* CTA */}
          <div className="mt-14 rounded-3xl bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#06B6D4] p-8 text-center text-white shadow-glow-lg sm:p-10">
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to test all 9 modules live?</h2>
            <p className="mx-auto mt-2 max-w-xl text-xs text-indigo-100 sm:text-sm">
              Register your account in seconds or jump straight in with our interactive dashboard.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
              >
                Create Free Account <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
