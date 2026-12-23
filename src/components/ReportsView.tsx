"use client";

import React, { useState } from "react";
import { Download, Search, ShieldCheck } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNexFlow } from "@/lib/store";
import { detectDuplicates, downloadTextFile, formatCurrency, todayISO } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { GlassDepthLayer, GlassTiltCard } from "@/components/glass/GlassTiltCard";

const COLORS = ["#4F46E5", "#7C3AED", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899"];

const EFFICIENCY_TREND = [
  { month: "Jul", automated: 420, manual: 380 },
  { month: "Aug", automated: 610, manual: 290 },
  { month: "Sep", automated: 780, manual: 220 },
  { month: "Oct", automated: 940, manual: 170 },
  { month: "Nov", automated: 1120, manual: 120 },
  { month: "Dec", automated: 1284, manual: 86 },
];

export function ReportsView() {
  const { state, pushToast } = useNexFlow();
  const [auditQuery, setAuditQuery] = useState("");

  const deptMap: Record<string, number> = {};
  for (const inv of state.invoices) {
    if (inv.status === "flagged" || inv.status === "rejected") continue;
    deptMap[inv.department] = (deptMap[inv.department] || 0) + inv.total;
  }
  const spendData = Object.entries(deptMap)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  const totalSpend = spendData.reduce((s, d) => s + d.value, 0);
  const dupSavings = detectDuplicates(state.invoices).reduce((s, p) => s + p.duplicate.total, 0);
  const automationRate = Math.round((1284 / (1284 + 86)) * 100);

  const filteredAudit = state.auditLog.filter(
    (e) =>
      !auditQuery.trim() ||
      `${e.actor} ${e.action} ${e.target} ${e.channel} ${e.outcome}`
        .toLowerCase()
        .includes(auditQuery.toLowerCase())
  );

  const downloadExecutiveReport = () => {
    const md = `# NexFlow AI Executive Report (${todayISO()})\n\n- Valid Spend: ${formatCurrency(totalSpend)}\n- Duplicates Prevented: ${formatCurrency(dupSavings)}\n- Automation Rate: ${automationRate}%\n- Hours Saved: ${state.hoursSaved}\n- Tasks Automated: ${state.tasksAutomated}\n\n## Spend by Department\n${spendData.map((d) => `- ${d.name}: ${formatCurrency(d.value)}`).join("\n")}\n\n## Audit Events (${state.auditLog.length})\n${state.auditLog.slice(0, 15).map((e) => `- [${e.timestamp}] ${e.actor} (${e.channel}): ${e.action} — ${e.target} (${e.outcome})`).join("\n")}`;
    downloadTextFile(`nexflow-executive-report-${todayISO()}.md`, md, "text/markdown;charset=utf-8");
    pushToast("Executive report downloaded (.md)");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 lg:p-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <p className="text-xs font-medium text-slate-500">Valid Invoice Spend</p>
          <GlassDepthLayer depth={26}>
            <p className="mt-1.5 text-2xl font-bold text-slate-900">{formatCurrency(totalSpend)}</p>
          </GlassDepthLayer>
        </GlassTiltCard>
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <p className="text-xs font-medium text-slate-500">Duplicates Prevented</p>
          <GlassDepthLayer depth={26}>
            <p className="mt-1.5 text-2xl font-bold text-emerald-600">{formatCurrency(dupSavings)}</p>
          </GlassDepthLayer>
        </GlassTiltCard>
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="p-4">
          <p className="text-xs font-medium text-slate-500">Automation Rate</p>
          <GlassDepthLayer depth={26}>
            <p className="mt-1.5 text-2xl font-bold gradient-text">{automationRate}%</p>
          </GlassDepthLayer>
        </GlassTiltCard>
        <GlassTiltCard tone="light" maxTilt={10} showOrb innerClassName="justify-between p-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Hours Saved</p>
            <GlassDepthLayer depth={26}>
              <p className="mt-1 text-2xl font-bold text-slate-900">{state.hoursSaved} hrs</p>
            </GlassDepthLayer>
          </div>
          <GlassDepthLayer depth={20}>
            <button
              onClick={downloadExecutiveReport}
              className="nf-btn-gradient mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold"
            >
              <Download className="h-3 w-3" /> Export Report
            </button>
          </GlassDepthLayer>
        </GlassTiltCard>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="nf-glass-card rounded-2xl p-5">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-600">
            Department Spend Allocation (USD)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spendData}>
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
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {spendData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nf-glass-card rounded-2xl p-5">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-600">
            AI Automated vs Manual Tasks (6 Months)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={EFFICIENCY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12 }} />
                <Area type="monotone" dataKey="automated" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.14} strokeWidth={2} name="AI Automated" />
                <Area type="monotone" dataKey="manual" stroke="#94A3B8" fill="#94A3B8" fillOpacity={0.12} strokeWidth={2} name="Manual Work" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div className="nf-glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Immutable Audit &amp; Security Log ({filteredAudit.length})
            </h3>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="Filter logs…"
              className="rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/60 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Channel</th>
                <th className="px-4 py-2.5">Action &amp; Target</th>
                <th className="px-4 py-2.5">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAudit.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-500">
                    {e.timestamp}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{e.actor}</td>
                  <td className="px-4 py-3 text-slate-500">{e.channel}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {e.action} <span className="font-normal text-slate-500">· {e.target}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">{e.details}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={e.outcome} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
