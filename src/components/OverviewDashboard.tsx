"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarDays,
  Check,
  Clock,
  Cpu,
  FileScan,
  FileText,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNexFlow } from "@/lib/store";
import { detectDuplicates, formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { ROLE_LABELS } from "@/lib/rbac";
import { AmbientGradientBg } from "@/components/AmbientGradientBg";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";
import { Floating3DIcon } from "@/components/glass/Floating3DIcon";
import { OcrScanModal } from "@/components/OcrScanModal";
import { Department } from "@/types/nexflow";

const DEPT_COLORS = ["#4F46E5", "#7C3AED", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899"];

const STATUS_COLORS: Record<string, string> = {
  paid: "#10B981",
  approved: "#4F46E5",
  pending: "#F59E0B",
  overdue: "#F97316",
  flagged: "#EF4444",
  rejected: "#94A3B8",
};

const VELOCITY_DATA = [
  { day: "Mon", automated: 164, manual: 18 },
  { day: "Tue", automated: 192, manual: 14 },
  { day: "Wed", automated: 215, manual: 11 },
  { day: "Thu", automated: 188, manual: 16 },
  { day: "Fri", automated: 242, manual: 9 },
  { day: "Sat", automated: 148, manual: 6 },
  { day: "Sun", automated: 135, manual: 5 },
];

export function OverviewDashboard() {
  const {
    state,
    setActiveTab,
    sendCommand,
    approveInvoice,
    approveLeave,
    approvePO,
  } = useNexFlow();

  const [deptFilter, setDeptFilter] = useState<"All" | Department>("All");
  const [quickPrompt, setQuickPrompt] = useState("");
  const [ocrOpen, setOcrOpen] = useState(false);

  const filteredInvoices =
    deptFilter === "All"
      ? state.invoices
      : state.invoices.filter((i) => i.department === deptFilter);

  const validSpend = filteredInvoices
    .filter((i) => i.status !== "flagged" && i.status !== "rejected")
    .reduce((s, i) => s + i.total, 0);

  const duplicates = detectDuplicates(state.invoices);
  const dupSavings = duplicates.reduce((s, d) => s + d.duplicate.total, 0);

  const pendingInv = state.invoices.filter((i) => i.status === "pending" || i.status === "overdue");
  const pendingLeave = state.leaveRequests.filter((l) => l.status === "pending");
  const pendingPO = state.purchaseOrders.filter((p) => p.status === "pending");
  const totalPending = pendingInv.length + pendingLeave.length + pendingPO.length;

  const urgentTickets = state.tickets.filter(
    (t) => t.status !== "resolved" && (t.priority === "Urgent" || t.priority === "High")
  ).length;

  // Department Bar Data
  const deptMap: Record<string, number> = {};
  for (const inv of state.invoices) {
    if (inv.status === "flagged" || inv.status === "rejected") continue;
    deptMap[inv.department] = (deptMap[inv.department] || 0) + inv.total;
  }
  const deptBarData = Object.entries(deptMap)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  // Invoice Status Donut Data
  const statusMap: Record<string, number> = {};
  for (const inv of filteredInvoices) {
    statusMap[inv.status] = (statusMap[inv.status] || 0) + 1;
  }
  const statusPieData = Object.entries(statusMap).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    key: name,
    value,
  }));

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setActiveTab("assistant");
    sendCommand(quickPrompt.trim());
    setQuickPrompt("");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 lg:p-6">
      {/* Animated Executive Welcome Hero Banner */}
      <AmbientGradientBg
        variant="dark"
        className="rounded-3xl p-6 text-white shadow-glow-lg sm:p-7 animate-fade-up"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
              {state.currentUser.company || "NexFlow Enterprise"} ·{" "}
              {ROLE_LABELS[state.currentUser.role].label}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Good day, <span className="gradient-text">{state.currentUser.name}</span>
            </h2>
            <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Your 5 AI engines are actively monitoring invoices, approvals, HR leave overlaps,
              customer SLAs, and spending anomalies.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => setActiveTab("assistant")}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:scale-[1.02] hover:bg-indigo-50"
            >
              <Bot className="h-4 w-4 text-indigo-600" />
              Open AI Assistant
            </button>
            <button
              onClick={() => setOcrOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <FileScan className="h-4 w-4 text-cyan-300" />
              Scan Invoice OCR
            </button>
          </div>
        </div>

        {/* Embedded Quick Natural-Language Bar */}
        <form
          onSubmit={handleQuickAsk}
          className="relative z-10 mt-5 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 p-1.5 backdrop-blur-xl focus-within:border-indigo-400/70 focus-within:bg-white/15"
        >
          <Sparkles className="ml-2.5 h-4 w-4 shrink-0 text-cyan-300" />
          <input
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder='Ask AI anything… e.g. "Detect duplicate invoices" or "Approve INV-1042"'
            className="min-w-0 flex-1 bg-transparent px-1 py-2 text-xs text-white placeholder:text-slate-300/80 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            className="nf-btn-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Send className="h-3.5 w-3.5" /> Ask AI
          </button>
        </form>
      </AmbientGradientBg>

      {/* Interactive KPI Cards Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Valid Spend Tracked",
            value: formatCurrency(validSpend),
            meta: `${deptFilter === "All" ? "All departments" : deptFilter}`,
            trend: "94% AI-verified",
            icon: TrendingUp,
            iconStyle: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
            tab: "invoices" as const,
          },
          {
            label: "Duplicate Risk Blocked",
            value: formatCurrency(dupSavings),
            meta: `${duplicates.length} active pair(s)`,
            trend: "99.5% match catch",
            icon: ShieldCheck,
            iconStyle: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
            tab: "invoices" as const,
          },
          {
            label: "Operational Time Saved",
            value: `${state.hoursSaved} hrs`,
            meta: `${state.tasksAutomated.toLocaleString()} tasks automated`,
            trend: "+18% this week",
            icon: Clock,
            iconStyle: "bg-violet-50 text-violet-600 ring-violet-200/70",
            tab: "reports" as const,
          },
          {
            label: "Pending Approvals",
            value: `${totalPending} items`,
            meta: `${urgentTickets} high/urgent ticket(s)`,
            trend: "Ready for review",
            icon: Zap,
            iconStyle: "bg-amber-50 text-amber-600 ring-amber-200/70",
            tab: "approvals" as const,
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <GlassTiltCard
              key={kpi.label}
              tone="light"
              maxTilt={11}
              showOrb
              onClick={() => setActiveTab(kpi.tab)}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-fade-up"
              innerClassName="p-5"
            >
              <div className="flex w-full items-start justify-between">
                <Floating3DIcon
                  depth={36}
                  className={`h-10 w-10 rounded-xl ring-1 ring-inset ${kpi.iconStyle}`}
                >
                  <Icon className="h-5 w-5" />
                </Floating3DIcon>
                <GlassDepthLayer depth={22}>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#2563EB]" />
                </GlassDepthLayer>
              </div>
              <GlassDepthLayer depth={14}>
                <p className="mt-4 text-xs font-medium text-slate-500">{kpi.label}</p>
              </GlassDepthLayer>
              <GlassDepthLayer depth={26}>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                  {kpi.value}
                </p>
              </GlassDepthLayer>
              <GlassDepthLayer depth={18}>
                <div className="mt-2.5 flex w-full items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-slate-500">{kpi.meta}</span>
                  <span className="shrink-0 rounded-full bg-white/90 px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-[#7C3AED]/15">
                    {kpi.trend}
                  </span>
                </div>
              </GlassDepthLayer>
            </GlassTiltCard>
          );
        })}
      </div>

      {/* Department Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Interactive Operations Analytics</h3>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-card">
          {(["All", "Engineering", "Operations", "Marketing", "Sales", "Finance", "HR"] as const).map(
            (d) => (
              <button
                key={d}
                onClick={() => setDeptFilter(d)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  deptFilter === d
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {d}
              </button>
            )
          )}
        </div>
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Automation Velocity Area Chart */}
        <div className="nf-glass-card rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Weekly Automation Velocity
              </h4>
              <p className="text-[11px] text-slate-400">
                AI-automated tasks vs manual interventions across 7 days
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Live Telemetry
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={VELOCITY_DATA}>
                <defs>
                  <linearGradient id="autoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #E2E8F0",
                    fontSize: 12,
                    boxShadow: "0 12px 24px -10px rgba(15,23,42,0.14)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="automated"
                  name="AI Automated"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#autoGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="manual"
                  name="Manual Work"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  fill="#94A3B8"
                  fillOpacity={0.08}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Invoice Status Distribution Donut */}
        <div className="nf-glass-card flex flex-col rounded-2xl p-5 lg:col-span-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Invoice Status Breakdown ({deptFilter})
          </h4>
          <p className="text-[11px] text-slate-400">
            {filteredInvoices.length} invoice(s) in current filter
          </p>
          <div className="mt-2 h-52 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {statusPieData.map((entry) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || "#6366F1"} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[11px]">
            {statusPieData.map((s) => (
              <span key={s.key} className="inline-flex items-center gap-1.5 text-slate-600">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[s.key] || "#6366F1" }}
                />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>

        {/* Department Spend Allocation Bar */}
        <div className="nf-glass-card rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Department Spend Allocation
              </h4>
              <p className="text-[11px] text-slate-400">Click any bar to filter KPIs above</p>
            </div>
            <button
              onClick={() => setActiveTab("reports")}
              className="text-[11px] font-semibold text-indigo-600 hover:underline"
            >
              Full Reports →
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(v: number) => [formatCurrency(v), "Spend"]}
                  contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }}
                />
                <Bar
                  dataKey="value"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    if (entry?.name) {
                      setDeptFilter((prev) =>
                        prev === entry.name ? "All" : (entry.name as Department)
                      );
                    }
                  }}
                >
                  {deptBarData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={DEPT_COLORS[idx % DEPT_COLORS.length]}
                      opacity={deptFilter === "All" || deptFilter === entry.name ? 1 : 0.35}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Models Live Status Panel */}
        <GlassTiltCard tone="light" maxTilt={5} scale={1.012} showOrb className="lg:col-span-5" innerClassName="p-5">
          <div className="mb-3 flex w-full items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Cpu className="h-4 w-4 text-[#2563EB]" /> AI Engine Health
            </h4>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-600">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
              All 5 Online
            </span>
          </div>
          <div className="w-full space-y-2.5">
            {[
              { name: "Intent & Action LLM Agent", metric: "98.2%", bar: 98, color: "bg-gradient-to-r from-[#2563EB] to-[#7C3AED]" },
              { name: "OCR Extraction Engine", metric: "97.8%", bar: 97, color: "bg-gradient-to-r from-[#06B6D4] to-[#2563EB]" },
              { name: "ML Duplicate Detector", metric: "99.5%", bar: 99, color: "bg-gradient-to-r from-rose-500 to-[#A855F7]" },
              { name: "NLP Sentiment Triage", metric: "94.1%", bar: 94, color: "bg-gradient-to-r from-emerald-500 to-[#06B6D4]" },
              { name: "RBAC Policy Guardrail", metric: "100%", bar: 100, color: "bg-gradient-to-r from-[#7C3AED] to-[#A855F7]" },
            ].map((eng) => (
              <div key={eng.name}>
                <div className="mb-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-slate-700">{eng.name}</span>
                  <span className="font-mono font-semibold text-slate-900">{eng.metric}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${eng.color}`}
                    style={{ width: `${eng.bar}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassTiltCard>
      </div>

      {/* Bottom Live Action Queue + Recent Audit */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="nf-glass-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Quick Approval Queue ({totalPending})
            </h4>
            <button
              onClick={() => setActiveTab("approvals")}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="space-y-2">
            {pendingInv.slice(0, 2).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-indigo-500" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {inv.id} · {inv.vendor}
                    </p>
                    <p className="text-[11px] text-slate-500">{formatCurrency(inv.total)}</p>
                  </div>
                </div>
                <button
                  onClick={() => approveInvoice(inv.id, "Manual UI")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  <Check className="h-3 w-3" /> Approve
                </button>
              </div>
            ))}
            {pendingLeave.slice(0, 1).map((lv) => (
              <div key={lv.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {lv.id} · {lv.employeeName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lv.days}d {lv.type} leave ({lv.startDate})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => approveLeave(lv.id, "Manual UI")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3 w-3" /> Approve
                </button>
              </div>
            ))}
            {pendingPO.slice(0, 1).map((po) => (
              <div key={po.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {po.id} · {po.item}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {po.vendor} · {formatCurrency(po.total)}
                  </p>
                </div>
                <button
                  onClick={() => approvePO(po.id, "Manual UI")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-700"
                >
                  <Check className="h-3 w-3" /> Approve
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="nf-glass-card rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Live Security &amp; Audit Feed
            </h4>
            <button
              onClick={() => setActiveTab("reports")}
              className="text-[11px] font-semibold text-indigo-600 hover:underline"
            >
              Open Log →
            </button>
          </div>
          <div className="space-y-2">
            {state.auditLog.slice(0, 4).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {e.action} <span className="font-normal text-slate-500">· {e.target}</span>
                  </p>
                  <p className="text-[10.5px] text-slate-400">
                    {e.actor} ({e.channel}) · {e.timestamp}
                  </p>
                </div>
                <StatusBadge value={e.outcome} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <OcrScanModal open={ocrOpen} onClose={() => setOcrOpen(false)} />
    </div>
  );
}
