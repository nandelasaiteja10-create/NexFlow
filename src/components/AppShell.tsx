"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  FileScan,
  FileText,
  Info,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  UserCog,
  Workflow,
  X,
  XCircle,
} from "lucide-react";
import { useNexFlow } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/rbac";
import { NavTab, Role } from "@/types/nexflow";
import { cn, detectDuplicates } from "@/lib/utils";
import { AmbientGradientBg } from "@/components/AmbientGradientBg";
import { OcrScanModal } from "@/components/OcrScanModal";
import { ProfileModal } from "@/components/ProfileModal";
import { CommandPalette } from "@/components/CommandPalette";

const NAV_GROUPS: {
  label: string;
  items: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    label: "Intelligence",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "assistant", label: "AI Assistant", icon: Bot },
      { id: "approvals", label: "Approvals & Flows", icon: Workflow },
    ],
  },
  {
    label: "Operations",
    items: [
      { id: "invoices", label: "Invoices & Pay", icon: FileText },
      { id: "leave", label: "People & Leave", icon: CalendarDays },
      { id: "support", label: "Customer Support", icon: LifeBuoy },
      { id: "purchase-orders", label: "Purchase Orders", icon: ShoppingCart },
    ],
  },
  {
    label: "Governance",
    items: [{ id: "reports", label: "Reports & Audit", icon: BarChart3 }],
  },
];

const HEADER_META: Record<NavTab, { title: string; subtitle: string }> = {
  overview: {
    title: "Executive Overview",
    subtitle: "Interactive automation metrics, live spend analytics, AI model telemetry & approvals",
  },
  assistant: {
    title: "AI Business Assistant",
    subtitle: "Natural-language command hub with live RBAC guardrails & workflow execution",
  },
  approvals: {
    title: "Approvals & Workflows",
    subtitle: "Unified cross-department approval queue with automated policy checks",
  },
  invoices: {
    title: "Invoices & Payments",
    subtitle: "OCR extraction, fuzzy duplicate detection, and payment tracking",
  },
  leave: {
    title: "People & Leave",
    subtitle: "Employee leave requests, balances & AI team overlap analysis",
  },
  support: {
    title: "Customer Support AI",
    subtitle: "Sentiment-triaged ticket queue with SLA timers & drafted AI replies",
  },
  "purchase-orders": {
    title: "Purchase Orders",
    subtitle: "Procurement tracking with automated department budget verification",
  },
  reports: {
    title: "Reports & Audit Log",
    subtitle: "Executive automation metrics, downloadable reports & immutable audit trail",
  },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    activeTab,
    setActiveTab,
    dbMode,
    switchRole,
    logout,
    markNotificationsRead,
    resetDemo,
    toasts,
    setCommandPaletteOpen,
  } = useNexFlow();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const pendingInv = state.invoices.filter((i) => i.status === "pending" || i.status === "overdue").length;
  const dupCount = detectDuplicates(state.invoices).length;
  const pendingLeave = state.leaveRequests.filter((l) => l.status === "pending").length;
  const pendingPO = state.purchaseOrders.filter((p) => p.status === "pending").length;
  const openTickets = state.tickets.filter((t) => t.status !== "resolved").length;
  const totalApprovals = pendingInv + pendingLeave + pendingPO;
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;

  const badgeCount = (id: NavTab) => {
    if (id === "approvals") return totalApprovals;
    if (id === "invoices") return dupCount > 0 ? dupCount : pendingInv;
    if (id === "leave") return pendingLeave;
    if (id === "support") return openTickets;
    if (id === "purchase-orders") return pendingPO;
    return 0;
  };

  const sidebarContent = (
    <div className="nf-sidebar flex h-full flex-col text-slate-300">
      {/* Brand */}
      <Link href="/" className="group flex items-center gap-3 border-b border-white/10 px-5 py-4 transition hover:bg-white/[0.04]">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#7C3AED] to-[#06B6D4] text-white shadow-lg shadow-[#2563EB]/35 transition-transform duration-300 group-hover:scale-105">
          <Sparkles className="h-5 w-5" />
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080B1F] bg-emerald-400" />
        </div>
        <div className="min-w-0">
          <span className="block text-[15px] font-extrabold tracking-[0.06em] text-white">
            NEXFLOW
          </span>
          <p className="truncate text-[11px] text-slate-400">Operations Autopilot</p>
        </div>
      </Link>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const count = badgeCount(item.id);
                const isDupBadge = item.id === "invoices" && dupCount > 0;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                      active
                        ? "nf-nav-active text-white"
                        : "text-slate-300/80 hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active ? "text-white" : "text-slate-500 group-hover:text-slate-300"
                      )}
                    />
                    <span className="flex-1 truncate text-left">{item.label}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                          isDupBadge
                            ? "bg-rose-500/20 text-rose-300 ring-1 ring-inset ring-rose-400/30"
                            : active
                            ? "bg-white/20 text-white"
                            : "bg-slate-800 text-slate-300"
                        )}
                      >
                        {isDupBadge ? `${count}!` : count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Quick OCR Trigger */}
        <div className="px-1 pt-2">
          <button
            onClick={() => {
              setOcrOpen(true);
              setMobileOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl border border-dashed border-indigo-400/30 bg-indigo-500/10 px-3 py-2.5 text-left text-xs font-medium text-indigo-200 transition hover:border-indigo-400/60 hover:bg-indigo-500/20"
          >
            <FileScan className="h-4 w-4 text-cyan-300" />
            <div>
              <p className="font-semibold text-white">Scan Invoice OCR</p>
              <p className="text-[10px] text-indigo-300/80">Auto-extract &amp; detect dupes</p>
            </div>
          </button>
        </div>
      </nav>

      {/* Role Switcher & User */}
      <div className="border-t border-rail-border p-3">
        <div className="relative">
          <button
            onClick={() => setRoleMenuOpen((v) => !v)}
            className="flex w-full items-center gap-2.5 rounded-xl bg-rail-hover p-2.5 text-left transition hover:bg-rail-active"
          >
            <div
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-bold text-white",
                state.currentUser.avatarColor
              )}
            >
              {state.currentUser.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{state.currentUser.name}</p>
              <p className="flex items-center gap-1 truncate text-[10px] text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                {ROLE_LABELS[state.currentUser.role].label}
              </p>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>

          {roleMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 z-30 mb-2 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-elevated">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Switch Role (Test RBAC)
              </p>
              {(["admin", "finance", "employee"] as Role[]).map((r) => {
                const isCur = state.currentUser.role === r;
                return (
                  <button
                    key={r}
                    onClick={() => {
                      switchRole(r);
                      setRoleMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition",
                      isCur ? "bg-indigo-600/30 text-white" : "text-slate-300 hover:bg-slate-800"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{ROLE_LABELS[r].label}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-indigo-300">
                        {ROLE_LABELS[r].badge}
                      </span>
                    </div>
                    <span className="mt-0.5 text-[10px] text-slate-400">{ROLE_LABELS[r].desc}</span>
                  </button>
                );
              })}
              <div className="my-1 border-t border-slate-800" />
              <button
                onClick={() => {
                  setRoleMenuOpen(false);
                  setProfileOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
              >
                <UserCog className="h-3.5 w-3.5" />
                Account &amp; Profile
              </button>
              <button
                onClick={() => {
                  resetDemo();
                  setRoleMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-amber-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
              <button
                onClick={async () => {
                  setRoleMenuOpen(false);
                  await logout();
                  window.location.assign("/");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const meta = HEADER_META[activeTab];

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F6FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <AmbientGradientBg variant="light" className="min-w-0 flex-1">
        {/* Top Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#7C3AED]/12 bg-white/75 px-4 backdrop-blur-xl lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold text-slate-900 lg:text-[17px]">
                  {meta.title}
                </h1>
                <span
                  className={cn(
                    "hidden items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 sm:inline-flex",
                    dbMode === "supabase"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                      : "bg-amber-50 text-amber-700 ring-amber-200/80"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full animate-pulse-dot",
                      dbMode === "supabase" ? "bg-emerald-500" : "bg-amber-500"
                    )}
                  />
                  {dbMode === "supabase" ? "Supabase Live" : "Local Sandbox"}
                </span>
              </div>
              <p className="hidden truncate text-xs text-slate-500 md:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Command Palette Trigger */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-slate-700 sm:flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Ask AI or jump…</span>
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 ring-1 ring-slate-200">
                Ctrl K
              </kbd>
            </button>

            {/* Quick Role Pill */}
            <span className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 xl:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              {ROLE_LABELS[state.currentUser.role].badge}
            </span>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen) markNotificationsRead();
                }}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <span className="text-xs font-semibold text-slate-900">Workflow Alerts</span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {state.notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setActiveTab(n.targetTab);
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-slate-50"
                      >
                        <AlertTriangle
                          className={cn(
                            "mt-0.5 h-4 w-4 shrink-0",
                            n.type === "alert"
                              ? "text-rose-500"
                              : n.type === "approval"
                              ? "text-indigo-500"
                              : "text-sky-500"
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                            {n.subtitle}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">{n.timestamp}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </AmbientGradientBg>

      {/* Global Modals */}
      <OcrScanModal open={ocrOpen} onClose={() => setOcrOpen(false)} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <CommandPalette onOpenOcr={() => setOcrOpen(true)} />

      {/* Toast Stack */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-elevated animate-fade-up",
              t.variant === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : t.variant === "warn"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : t.variant === "info"
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-emerald-200 bg-white text-slate-800"
            )}
          >
            {t.variant === "error" ? (
              <XCircle className="h-4 w-4 text-rose-600" />
            ) : t.variant === "warn" ? (
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            ) : t.variant === "info" ? (
              <Info className="h-4 w-4 text-indigo-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
            {t.title}
          </div>
        ))}
      </div>
    </div>
  );
}
