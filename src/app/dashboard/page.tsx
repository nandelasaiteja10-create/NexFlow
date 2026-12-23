"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { OverviewDashboard } from "@/components/OverviewDashboard";
import { AssistantView } from "@/components/AssistantView";
import { ApprovalsView } from "@/components/ApprovalsView";
import { InvoicesView } from "@/components/InvoicesView";
import { LeaveView } from "@/components/LeaveView";
import { SupportView } from "@/components/SupportView";
import { PurchaseOrdersView } from "@/components/PurchaseOrdersView";
import { ReportsView } from "@/components/ReportsView";
import { useNexFlow } from "@/lib/store";
import { Sparkles } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { activeTab, isAuthenticated, authReady } = useNexFlow();

  useEffect(() => {
    if (authReady && !isAuthenticated) {
      router.replace("/login");
    }
  }, [authReady, isAuthenticated, router]);

  if (!authReady || !isAuthenticated) {
    return (
      <div className="hero-mesh flex min-h-screen flex-col items-center justify-center gap-3 text-white">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 shadow-glow animate-pulse">
          <Sparkles className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-slate-300">Loading NexFlow AI Workspace…</p>
      </div>
    );
  }

  return (
    <AppShell>
      {activeTab === "overview" && <OverviewDashboard />}
      {activeTab === "assistant" && <AssistantView />}
      {activeTab === "approvals" && <ApprovalsView />}
      {activeTab === "invoices" && <InvoicesView />}
      {activeTab === "leave" && <LeaveView />}
      {activeTab === "support" && <SupportView />}
      {activeTab === "purchase-orders" && <PurchaseOrdersView />}
      {activeTab === "reports" && <ReportsView />}
    </AppShell>
  );
}
