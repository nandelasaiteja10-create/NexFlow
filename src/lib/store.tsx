"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { INITIAL_STATE } from "@/data/seed";
import { hasPermission, ROLE_LABELS, ROLE_PROFILES } from "@/lib/rbac";
import {
  AuditEntry,
  ChatMessage,
  Department,
  Invoice,
  LeaveRequest,
  LeaveType,
  NavTab,
  NexFlowState,
  PurchaseOrder,
  RegisteredAccount,
  Role,
} from "@/types/nexflow";
import { addDaysISO, formatCurrency, nowTimeLabel, nowTimestamp, todayISO, uid } from "@/lib/utils";
import { processNaturalLanguageQuery } from "@/lib/ai-engine";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const STORAGE_KEY = "nexflow_ai_state_v1";
const CHAT_KEY = "nexflow_ai_chat_v1";
const AUTH_SESSION_KEY = "nexflow_auth_session_v1";
const AUTH_USERS_KEY = "nexflow_registered_users_v1";

function createWelcomeMessage(state: NexFlowState, timestamp = "Just now"): ChatMessage {
  const pendingInv = state.invoices.filter((i) => i.status === "pending" || i.status === "overdue").length;
  const dupCount = state.invoices.filter((i) => i.duplicateOf).length;
  const urgentTkt = state.tickets.filter((t) => t.priority === "Urgent" && t.status !== "resolved").length;
  return {
    id: "MSG-WELCOME",
    sender: "assistant",
    timestamp,
    roleSnapshot: state.currentUser.role,
    intent: "daily_briefing",
    confidence: 99,
    rbacStatus: "allowed",
    text: `Welcome back, **${state.currentUser.name}**. I've scanned your live business operations: **${pendingInv} invoices** need action, **${dupCount} duplicate invoices** are blocked ($13,716 saved), and **${urgentTkt} urgent customer ticket** is approaching SLA. What would you like me to handle?`,
    trace: [
      { label: "Engine", value: "NexFlow NLP + RBAC Guardrails", status: "ok" },
      { label: "Data Sync", value: "Live local ledger connected", status: "info" },
      { label: "Duplicate Guard", value: `${dupCount} active block(s)`, status: "warn" },
    ],
    blocks: [
      {
        type: "kpis",
        title: "Real-Time Operations Pulse",
        data: {
          pendingInvoices: pendingInv,
          duplicates: dupCount,
          pendingLeaves: state.leaveRequests.filter((l) => l.status === "pending").length,
          urgentTickets: state.tickets.filter((t) => t.status !== "resolved" && (t.priority === "Urgent" || t.priority === "High")).length,
        },
      },
    ],
    followUps: [
      "What needs my approval today?",
      "Detect duplicate invoices",
      "Show overdue invoices",
      "Generate an executive summary report",
      "Draft reply for TKT-882",
    ],
  };
}

interface ToastItem {
  id: string;
  title: string;
  variant: "success" | "warn" | "error" | "info";
}

interface NexFlowContextValue {
  state: NexFlowState;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  dbMode: "supabase" | "local";
  isAuthenticated: boolean;
  authReady: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (payload: {
    name: string;
    email: string;
    company: string;
    department: Department;
    role: Role;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean }>;
  demoLogin: (role: Role) => void;
  logout: () => Promise<void>;
  updateUserProfile: (payload: {
    full_name: string;
    avatar_url: string | null;
    company: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  messages: ChatMessage[];
  sendCommand: (text: string) => void;
  injectAssistantMessage: (msg: ChatMessage, userLabel?: string) => void;
  isThinking: boolean;
  switchRole: (role: Role) => void;
  approveInvoice: (id: string, channel?: AuditEntry["channel"]) => boolean;
  rejectInvoice: (id: string, channel?: AuditEntry["channel"]) => boolean;
  flagInvoice: (id: string, channel?: AuditEntry["channel"]) => boolean;
  payInvoice: (id: string, channel?: AuditEntry["channel"]) => boolean;
  bulkApproveInvoices: (ids: string[], channel?: AuditEntry["channel"]) => number;
  addInvoice: (invoice: Invoice, channel?: AuditEntry["channel"]) => void;
  approveLeave: (id: string, channel?: AuditEntry["channel"]) => boolean;
  rejectLeave: (id: string, channel?: AuditEntry["channel"]) => boolean;
  submitLeave: (payload: { type: LeaveType; days: number; startDate: string; endDate: string; reason: string }) => LeaveRequest;
  approvePO: (id: string, channel?: AuditEntry["channel"]) => boolean;
  rejectPO: (id: string, channel?: AuditEntry["channel"]) => boolean;
  createPO: (payload: { vendor: string; item: string; quantity: number; unitPrice: number; total: number; department: Department }) => PurchaseOrder;
  resolveTicket: (id: string, reply?: string, channel?: AuditEntry["channel"]) => boolean;
  undoAction: (messageId: string) => void;
  markNotificationsRead: () => void;
  resetDemo: () => void;
  toasts: ToastItem[];
  pushToast: (title: string, variant?: ToastItem["variant"]) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
}

const NexFlowContext = createContext<NexFlowContextValue | null>(null);

export function NexFlowProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NexFlowState>(INITIAL_STATE);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [dbMode] = useState<"supabase" | "local">(isSupabaseConfigured() ? "supabase" : "local");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([createWelcomeMessage(INITIAL_STATE)]);
  const [isThinking, setIsThinking] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Hydrate from localStorage + Supabase Auth / Realtime when configured
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as NexFlowState;
        if (parsed?.invoices?.length) {
          setState(parsed);
        }
      }
      const rawChat = localStorage.getItem(CHAT_KEY);
      if (rawChat) {
        const parsedChat = JSON.parse(rawChat) as ChatMessage[];
        if (parsedChat?.length) {
          setMessages(parsedChat);
        }
      } else {
        setMessages([createWelcomeMessage(INITIAL_STATE, nowTimeLabel())]);
      }
      const session = localStorage.getItem(AUTH_SESSION_KEY);
      if (session) {
        setIsAuthenticated(true);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
      setAuthReady(true);
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const loadSupabaseProfile = async (user: {
      id: string;
      email?: string;
      app_metadata?: Record<string, unknown>;
      user_metadata?: Record<string, unknown>;
    }) => {
      const { data: row } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const meta = user.user_metadata || {};
      const rawProv = String(row?.auth_provider || user.app_metadata?.provider || "email");
      const authProvider = (
        ["email", "google", "linkedin_oidc", "facebook"].includes(rawProv) ? rawProv : "email"
      ) as "email" | "google" | "linkedin_oidc" | "facebook";
      const role = ((row?.role || meta.role) as Role) || "employee";
      const name = String(row?.full_name || meta.full_name || meta.name || user.email?.split("@")[0] || "NEXFLOW User");
      const dept = ((row?.department || meta.department) as Department) || "Operations";

      setState((prev) => ({
        ...prev,
        currentUser: {
          id: user.id,
          name,
          title: ROLE_LABELS[role].label,
          email: String(row?.email || user.email || ""),
          company: String(row?.company || meta.company || "NEXFLOW Workspace"),
          role,
          department: dept,
          avatarInitials: makeInitials(name),
          avatarColor:
            role === "admin"
              ? "from-[#2563EB] to-[#7C3AED]"
              : role === "finance"
              ? "from-emerald-500 to-teal-600"
              : "from-amber-500 to-orange-600",
          avatarUrl: row?.avatar_url || (meta.avatar_url as string | undefined) || null,
          authProvider,
        },
      }));
      setIsAuthenticated(true);
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        loadSupabaseProfile(data.session.user);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setIsAuthenticated(false);
        return;
      }
      if (session?.user) {
        loadSupabaseProfile(session.user);
      }
    });

    // Subscribe to Supabase Realtime updates across core workflow tables
    const channel = supabase
      .channel("nexflow-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, () => {
        pushToast("Live update synced from Supabase (Invoices)", "info");
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "leave_requests" }, () => {
        pushToast("Live update synced from Supabase (Leave)", "info");
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "purchase_orders" }, () => {
        pushToast("Live update synced from Supabase (POs)", "info");
      })
      .subscribe();

    return () => {
      sub.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore
    }
  }, [messages, hydrated]);

  const pushToast = useCallback((title: string, variant: ToastItem["variant"] = "success") => {
    const id = uid("TST");
    setToasts((prev) => [...prev.slice(-3), { id, title, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const appendAudit = useCallback(
    (entry: Omit<AuditEntry, "id" | "timestamp" | "actor" | "role">, user = state.currentUser) => {
      const full: AuditEntry = {
        ...entry,
        id: uid("AUD"),
        timestamp: nowTimestamp(),
        actor: user.name,
        role: user.role,
      };
      setState((prev) => ({
        ...prev,
        auditLog: [full, ...prev.auditLog],
      }));
    },
    [state.currentUser]
  );

  const switchRole = useCallback(
    (role: Role) => {
      const profile = ROLE_PROFILES[role];
      setState((prev) => ({
        ...prev,
        currentUser: profile,
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: profile.name,
            role: profile.role,
            channel: "Manual UI",
            action: "Role Context Switched",
            target: ROLE_LABELS[role].label,
            outcome: "executed",
            details: `RBAC permissions updated to '${ROLE_LABELS[role].badge}'.`,
          },
          ...prev.auditLog,
        ],
      }));
      pushToast(`Switched to ${profile.name} (${ROLE_LABELS[role].label})`, "info");
    },
    [pushToast]
  );

  const approveInvoice = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "invoice:approve")) {
        appendAudit({ channel, action: "RBAC Denied: Approve Invoice", target: id, outcome: "denied", details: "Insufficient role permissions." });
        pushToast(`Permission denied: ${ROLE_LABELS[state.currentUser.role].label} cannot approve invoices.`, "error");
        return false;
      }
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === id);
        if (!inv) return prev;
        return {
          ...prev,
          hoursSaved: Math.round((prev.hoursSaved + 0.3) * 10) / 10,
          tasksAutomated: prev.tasksAutomated + 1,
          invoices: prev.invoices.map((i) =>
            i.id === id ? { ...i, status: "approved", approvedBy: prev.currentUser.name } : i
          ),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Approved Invoice",
              target: `${inv.id} (${formatCurrency(inv.total)})`,
              department: inv.department,
              outcome: "executed",
              details: `Approved ${inv.vendor} invoice.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Invoice ${id} approved`);
      return true;
    },
    [appendAudit, pushToast, state.currentUser.role]
  );

  const rejectInvoice = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "invoice:reject")) {
        pushToast("Permission denied: cannot reject invoices.", "error");
        return false;
      }
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === id);
        if (!inv) return prev;
        return {
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? { ...i, status: "rejected" } : i)),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Rejected Invoice",
              target: `${inv.id} (${formatCurrency(inv.total)})`,
              department: inv.department,
              outcome: "executed",
              details: `Invoice rejected and removed from payment queue.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Invoice ${id} rejected`, "warn");
      return true;
    },
    [pushToast, state.currentUser.role]
  );

  const flagInvoice = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === id);
        if (!inv) return prev;
        return {
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? { ...i, status: "flagged" } : i)),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Flagged Duplicate & Blocked Payment",
              target: `${inv.id} (${formatCurrency(inv.total)})`,
              department: inv.department,
              outcome: "flagged",
              details: `Payment placed on hold to prevent double billing.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`${id} flagged & payment blocked`, "warn");
      return true;
    },
    [pushToast]
  );

  const payInvoice = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "invoice:pay")) {
        appendAudit({ channel, action: "RBAC Denied: Pay Invoice", target: id, outcome: "denied", details: "Role lacks invoice:pay permission." });
        pushToast("Permission denied: cannot disburse payments.", "error");
        return false;
      }
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === id);
        if (!inv) return prev;
        return {
          ...prev,
          hoursSaved: Math.round((prev.hoursSaved + 0.4) * 10) / 10,
          tasksAutomated: prev.tasksAutomated + 1,
          invoices: prev.invoices.map((i) =>
            i.id === id ? { ...i, status: "paid", paidDate: todayISO(), approvedBy: i.approvedBy || prev.currentUser.name } : i
          ),
          payments: [
            {
              id: uid("PAY"),
              invoiceId: inv.id,
              vendor: inv.vendor,
              amount: inv.total,
              method: "ACH Transfer",
              date: todayISO(),
              status: "Settled",
              reference: `ACH-${Math.floor(1000000 + Math.random() * 8999999)}`,
            },
            ...prev.payments,
          ],
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Settled Invoice Payment",
              target: `${inv.id} (${formatCurrency(inv.total)})`,
              department: inv.department,
              outcome: "executed",
              details: `ACH disbursement completed for ${inv.vendor}.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Payment settled for ${id}`);
      return true;
    },
    [appendAudit, pushToast, state.currentUser.role]
  );

  const bulkApproveInvoices = useCallback(
    (ids: string[], channel: AuditEntry["channel"] = "AI Assistant") => {
      if (!hasPermission(state.currentUser.role, "invoice:approve")) {
        pushToast("Permission denied: cannot bulk approve invoices.", "error");
        return 0;
      }
      const idSet = new Set(ids);
      setState((prev) => ({
        ...prev,
        hoursSaved: Math.round((prev.hoursSaved + ids.length * 0.35) * 10) / 10,
        tasksAutomated: prev.tasksAutomated + ids.length,
        invoices: prev.invoices.map((i) =>
          idSet.has(i.id) ? { ...i, status: "approved", approvedBy: prev.currentUser.name } : i
        ),
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: prev.currentUser.name,
            role: prev.currentUser.role,
            channel,
            action: `Bulk Approved ${ids.length} Invoices`,
            target: ids.join(", "),
            outcome: "executed",
            details: `Approved clean invoices under policy threshold.`,
          },
          ...prev.auditLog,
        ],
      }));
      pushToast(`Bulk approved ${ids.length} invoices`);
      return ids.length;
    },
    [pushToast, state.currentUser.role]
  );

  const addInvoice = useCallback(
    (invoice: Invoice, channel: AuditEntry["channel"] = "OCR Engine") => {
      setState((prev) => ({
        ...prev,
        hoursSaved: Math.round((prev.hoursSaved + 0.5) * 10) / 10,
        tasksAutomated: prev.tasksAutomated + 1,
        invoices: [invoice, ...prev.invoices],
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: prev.currentUser.name,
            role: prev.currentUser.role,
            channel,
            action: invoice.status === "flagged" ? "OCR Ingested & Flagged Duplicate" : "OCR Ingested Invoice",
            target: `${invoice.id} (${formatCurrency(invoice.total)})`,
            department: invoice.department,
            outcome: invoice.status === "flagged" ? "flagged" : "executed",
            details: invoice.aiSummary,
          },
          ...prev.auditLog,
        ],
      }));
      pushToast(
        invoice.status === "flagged"
          ? `${invoice.id} queued & flagged as duplicate!`
          : `${invoice.id} extracted & added to ledger`,
        invoice.status === "flagged" ? "warn" : "success"
      );
    },
    [pushToast]
  );

  const approveLeave = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "leave:approve")) {
        appendAudit({ channel, action: "RBAC Denied: Approve Leave", target: id, outcome: "denied", details: "Requires Admin (VP Ops)." });
        pushToast("Permission denied: only Admin can approve leave requests.", "error");
        return false;
      }
      setState((prev) => {
        const lv = prev.leaveRequests.find((l) => l.id === id);
        if (!lv) return prev;
        return {
          ...prev,
          hoursSaved: Math.round((prev.hoursSaved + 0.2) * 10) / 10,
          tasksAutomated: prev.tasksAutomated + 1,
          leaveRequests: prev.leaveRequests.map((l) =>
            l.id === id ? { ...l, status: "approved", reviewedBy: prev.currentUser.name } : l
          ),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Approved Leave Request",
              target: `${lv.id} (${lv.employeeName})`,
              department: lv.department,
              outcome: "executed",
              details: `${lv.days} day(s) ${lv.type} leave (${lv.startDate} → ${lv.endDate}).`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Leave request ${id} approved`);
      return true;
    },
    [appendAudit, pushToast, state.currentUser.role]
  );

  const rejectLeave = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "leave:approve")) {
        pushToast("Permission denied: only Admin can reject leave requests.", "error");
        return false;
      }
      setState((prev) => {
        const lv = prev.leaveRequests.find((l) => l.id === id);
        if (!lv) return prev;
        return {
          ...prev,
          leaveRequests: prev.leaveRequests.map((l) =>
            l.id === id ? { ...l, status: "rejected", reviewedBy: prev.currentUser.name } : l
          ),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Rejected Leave Request",
              target: `${lv.id} (${lv.employeeName})`,
              department: lv.department,
              outcome: "executed",
              details: `Rejected via ${channel}.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Leave request ${id} rejected`, "warn");
      return true;
    },
    [pushToast, state.currentUser.role]
  );

  const submitLeave = useCallback(
    (payload: { type: LeaveType; days: number; startDate: string; endDate: string; reason: string }) => {
      const req: LeaveRequest = {
        id: `LV-${Math.floor(310 + Math.random() * 680)}`,
        employeeName: state.currentUser.name,
        employeeId: state.currentUser.id,
        department: state.currentUser.department,
        type: payload.type,
        startDate: payload.startDate,
        endDate: payload.endDate,
        days: payload.days,
        reason: payload.reason,
        status: "pending",
        balanceRemaining: Math.max(0, 16 - payload.days),
        aiRecommendation: payload.days <= 5 ? "approve" : "review",
        aiNote: `Submitted via NexFlow AI. Sufficient balance (${Math.max(0, 16 - payload.days)}d remaining after approval).`,
        submittedAt: todayISO(),
      };
      setState((prev) => ({
        ...prev,
        leaveRequests: [req, ...prev.leaveRequests],
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: prev.currentUser.name,
            role: prev.currentUser.role,
            channel: "AI Assistant",
            action: "Submitted Leave Request",
            target: `${req.id} (${req.days}d ${req.type})`,
            department: req.department,
            outcome: "executed",
            details: req.reason,
          },
          ...prev.auditLog,
        ],
      }));
      pushToast(`Leave request ${req.id} submitted`);
      return req;
    },
    [pushToast, state.currentUser]
  );

  const approvePO = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "po:approve")) {
        appendAudit({ channel, action: "RBAC Denied: Approve PO", target: id, outcome: "denied", details: "Requires Finance or Admin." });
        pushToast("Permission denied: cannot approve Purchase Orders.", "error");
        return false;
      }
      setState((prev) => {
        const po = prev.purchaseOrders.find((p) => p.id === id);
        if (!po) return prev;
        return {
          ...prev,
          hoursSaved: Math.round((prev.hoursSaved + 0.3) * 10) / 10,
          tasksAutomated: prev.tasksAutomated + 1,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === id ? { ...p, status: "approved", approvedBy: prev.currentUser.name } : p
          ),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: "Approved Purchase Order",
              target: `${po.id} (${formatCurrency(po.total)})`,
              department: po.department,
              outcome: "executed",
              details: `${po.quantity}× ${po.item} from ${po.vendor}.`,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Purchase Order ${id} approved`);
      return true;
    },
    [appendAudit, pushToast, state.currentUser.role]
  );

  const rejectPO = useCallback(
    (id: string, channel: AuditEntry["channel"] = "Manual UI") => {
      if (!hasPermission(state.currentUser.role, "po:approve")) {
        pushToast("Permission denied: cannot reject Purchase Orders.", "error");
        return false;
      }
      setState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) => (p.id === id ? { ...p, status: "rejected" } : p)),
      }));
      pushToast(`Purchase Order ${id} rejected`, "warn");
      return true;
    },
    [pushToast, state.currentUser.role]
  );

  const createPO = useCallback(
    (payload: { vendor: string; item: string; quantity: number; unitPrice: number; total: number; department: Department }) => {
      const po: PurchaseOrder = {
        id: `PO-${Math.floor(2100 + Math.random() * 800)}`,
        vendor: payload.vendor,
        item: payload.item,
        quantity: payload.quantity,
        unitPrice: payload.unitPrice,
        total: payload.total,
        department: payload.department,
        requestedBy: state.currentUser.name,
        status: "pending",
        budgetRemaining: 28000,
        createdAt: todayISO(),
        expectedDelivery: addDaysISO(todayISO(), 10),
        aiRiskScore: payload.total > 15000 ? "Medium" : "Low",
      };
      setState((prev) => ({
        ...prev,
        purchaseOrders: [po, ...prev.purchaseOrders],
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: prev.currentUser.name,
            role: prev.currentUser.role,
            channel: "AI Assistant",
            action: "Created Purchase Order",
            target: `${po.id} (${formatCurrency(po.total)})`,
            department: po.department,
            outcome: "executed",
            details: `${po.quantity}× ${po.item} from ${po.vendor}.`,
          },
          ...prev.auditLog,
        ],
      }));
      pushToast(`Purchase Order ${po.id} created`);
      return po;
    },
    [pushToast, state.currentUser.name]
  );

  const resolveTicket = useCallback(
    (id: string, reply?: string, channel: AuditEntry["channel"] = "Manual UI") => {
      setState((prev) => {
        const tkt = prev.tickets.find((t) => t.id === id);
        if (!tkt) return prev;
        return {
          ...prev,
          hoursSaved: Math.round((prev.hoursSaved + 0.25) * 10) / 10,
          tasksAutomated: prev.tasksAutomated + 1,
          tickets: prev.tickets.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: "resolved",
                  slaMinutesLeft: 0,
                  lastReply: reply || t.aiDraftReply,
                  resolvedBy: prev.currentUser.name,
                }
              : t
          ),
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: prev.currentUser.name,
              role: prev.currentUser.role,
              channel,
              action: reply ? "Sent AI Reply & Resolved Ticket" : "Resolved Support Ticket",
              target: `${tkt.id} (${tkt.company})`,
              outcome: "executed",
              details: tkt.subject,
            },
            ...prev.auditLog,
          ],
        };
      });
      pushToast(`Ticket ${id} resolved`);
      return true;
    },
    [pushToast]
  );

  const undoAction = useCallback(
    (messageId: string) => {
      const msg = messages.find((m) => m.id === messageId);
      if (!msg?.undoSnapshot || msg.undone) return;
      const { entityType, entityId, previousStatus, label } = msg.undoSnapshot;

      setState((prev) => {
        const next = { ...prev };
        if (entityType === "invoice") {
          next.invoices = prev.invoices.map((i) =>
            i.id === entityId ? { ...i, status: previousStatus as Invoice["status"] } : i
          );
        } else if (entityType === "leave") {
          next.leaveRequests = prev.leaveRequests.map((l) =>
            l.id === entityId ? { ...l, status: previousStatus as LeaveRequest["status"] } : l
          );
        } else if (entityType === "po") {
          next.purchaseOrders = prev.purchaseOrders.map((p) =>
            p.id === entityId ? { ...p, status: previousStatus as PurchaseOrder["status"] } : p
          );
        } else if (entityType === "ticket") {
          next.tickets = prev.tickets.map((t) =>
            t.id === entityId ? { ...t, status: previousStatus as NexFlowState["tickets"][number]["status"] } : t
          );
        }
        next.auditLog = [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: prev.currentUser.name,
            role: prev.currentUser.role,
            channel: "AI Assistant",
            action: "Reverted Action (Undo)",
            target: entityId,
            outcome: "reverted",
            details: `Undid: ${label} → restored status '${previousStatus}'.`,
          },
          ...prev.auditLog,
        ];
        return next;
      });
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, undone: true } : m)));
      pushToast(`Reverted: ${label}`, "info");
    },
    [messages, pushToast]
  );

  const sendCommand = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const userMsg: ChatMessage = {
        id: uid("USR"),
        sender: "user",
        text: trimmed,
        timestamp: nowTimeLabel(),
        roleSnapshot: state.currentUser.role,
      };
      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);

      const snapshot = state;
      setTimeout(() => {
        const result = processNaturalLanguageQuery(trimmed, snapshot);

        if (result.autoExecute) {
          const { type, id } = result.autoExecute;
          if (type === "approve_invoice") approveInvoice(id, "AI Assistant");
          else if (type === "reject_invoice") rejectInvoice(id, "AI Assistant");
          else if (type === "pay_invoice") payInvoice(id, "AI Assistant");
          else if (type === "flag_duplicate") flagInvoice(id, "AI Assistant");
          else if (type === "approve_leave") approveLeave(id, "AI Assistant");
          else if (type === "reject_leave") rejectLeave(id, "AI Assistant");
          else if (type === "approve_po") approvePO(id, "AI Assistant");
          else if (type === "reject_po") rejectPO(id, "AI Assistant");
          else if (type === "resolve_ticket") resolveTicket(id, undefined, "AI Assistant");
        }

        if (result.logDenied) {
          appendAudit({
            channel: "AI Assistant",
            action: result.logDenied.action,
            target: result.logDenied.target,
            outcome: "denied",
            details: result.logDenied.details,
          });
        }

        setMessages((prev) => [...prev, result.message]);
        setIsThinking(false);
      }, 360);
    },
    [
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
      appendAudit,
    ]
  );

  const injectAssistantMessage = useCallback(
    (msg: ChatMessage, userLabel?: string) => {
      setMessages((prev) => {
        const next = [...prev];
        if (userLabel) {
          next.push({
            id: uid("USR"),
            sender: "user",
            text: userLabel,
            timestamp: nowTimeLabel(),
            roleSnapshot: state.currentUser.role,
          });
        }
        next.push(msg);
        return next;
      });
    },
    [state.currentUser.role]
  );

  const markNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const makeInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "NF";

  const demoLogin = useCallback(
    (role: Role) => {
      const profile = ROLE_PROFILES[role];
      setState((prev) => ({
        ...prev,
        currentUser: profile,
        auditLog: [
          {
            id: uid("AUD"),
            timestamp: nowTimestamp(),
            actor: profile.name,
            role: profile.role,
            channel: "Manual UI",
            action: "Signed In (Demo Workspace)",
            target: ROLE_LABELS[role].label,
            outcome: "executed",
            details: `Authenticated via quick demo login as ${ROLE_LABELS[role].label}.`,
          },
          ...prev.auditLog,
        ],
      }));
      setIsAuthenticated(true);
      setActiveTab("overview");
      try {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ email: profile.email, role }));
      } catch {
        // ignore
      }
      pushToast(`Welcome back, ${profile.name}!`, "success");
    },
    [pushToast]
  );

  const signup = useCallback(
    async (payload: {
      name: string;
      email: string;
      company: string;
      department: Department;
      role: Role;
      password: string;
    }) => {
      const email = payload.email.trim().toLowerCase();
      if (!payload.name.trim() || !email.includes("@") || payload.password.length < 6) {
        return { ok: false, error: "Please enter a valid name, email, and password (6+ chars)." };
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const { data, error } = await supabase.auth.signUp({
          email,
          password: payload.password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
            data: {
              full_name: payload.name.trim(),
              company: payload.company.trim() || "NEXFLOW Workspace",
              department: payload.department,
              role: payload.role,
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        // Supabase returns empty identities array when email already exists (with confirmation enabled)
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return {
            ok: false,
            error: "An account with this email already exists. Please log in instead.",
          };
        }
        if (data.user && !data.session) {
          return { ok: true, needsEmailConfirm: true };
        }
      }

      try {
        const raw = localStorage.getItem(AUTH_USERS_KEY);
        const accounts: RegisteredAccount[] = raw ? JSON.parse(raw) : [];
        if (!supabase && accounts.some((a) => a.email === email)) {
          return { ok: false, error: "An account with this email already exists. Please log in." };
        }
        const nextAcc: RegisteredAccount = {
          email,
          password: payload.password,
          name: payload.name.trim(),
          company: payload.company.trim() || "NexFlow Org",
          department: payload.department,
          role: payload.role,
          createdAt: todayISO(),
        };
        if (!accounts.some((a) => a.email === email)) {
          localStorage.setItem(AUTH_USERS_KEY, JSON.stringify([nextAcc, ...accounts]));
        }
        const colorMap: Record<Role, string> = {
          admin: "from-indigo-500 to-violet-600",
          finance: "from-emerald-500 to-teal-600",
          employee: "from-amber-500 to-orange-600",
        };
        const userProfile = {
          id: uid("USR"),
          name: nextAcc.name,
          title: ROLE_LABELS[nextAcc.role].label,
          email: nextAcc.email,
          company: nextAcc.company,
          role: nextAcc.role,
          department: nextAcc.department,
          avatarInitials: makeInitials(nextAcc.name),
          avatarColor: colorMap[nextAcc.role],
        };
        setState((prev) => ({
          ...prev,
          currentUser: userProfile,
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: userProfile.name,
              role: userProfile.role,
              channel: "Manual UI",
              action: supabase ? "Supabase Account Created" : "Workspace Account Created",
              target: `${userProfile.company} (${ROLE_LABELS[userProfile.role].label})`,
              department: userProfile.department,
              outcome: "executed",
              details: `New user registered (${userProfile.email}).`,
            },
            ...prev.auditLog,
          ],
        }));
        setIsAuthenticated(true);
        setActiveTab("overview");
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ email, role: nextAcc.role }));
        pushToast(`Workspace ready! Welcome, ${userProfile.name}.`, "success");
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not save account." };
      }
    },
    [pushToast]
  );

  const login = useCallback(
    async (emailInput: string, password: string) => {
      const email = emailInput.trim().toLowerCase();
      if (!email || !password) {
        return { ok: false, error: "Please enter both email and password." };
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { ok: false, error: error.message };
        const meta = data.user?.user_metadata || {};
        const role = (meta.role as Role) || "employee";
        const name = String(meta.full_name || email.split("@")[0]);
        const userProfile = {
          id: data.user?.id || uid("USR"),
          name,
          title: ROLE_LABELS[role].label,
          email,
          company: String(meta.company || "NexFlow Org"),
          role,
          department: (meta.department as Department) || "Operations",
          avatarInitials: makeInitials(name),
          avatarColor:
            role === "admin"
              ? "from-indigo-500 to-violet-600"
              : role === "finance"
              ? "from-emerald-500 to-teal-600"
              : "from-amber-500 to-orange-600",
        };
        setState((prev) => ({ ...prev, currentUser: userProfile }));
        setIsAuthenticated(true);
        setActiveTab("overview");
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ email, role }));
        pushToast(`Signed in via Supabase as ${name}`, "success");
        return { ok: true };
      }

      // Check built-in demo accounts
      const builtIn = Object.values(ROLE_PROFILES).find((p) => p.email.toLowerCase() === email);
      if (builtIn) {
        demoLogin(builtIn.role);
        return { ok: true };
      }
      try {
        const raw = localStorage.getItem(AUTH_USERS_KEY);
        const accounts: RegisteredAccount[] = raw ? JSON.parse(raw) : [];
        const match = accounts.find((a) => a.email === email && a.password === password);
        if (!match) {
          return {
            ok: false,
            error: "Invalid email or password. Try a demo role button below or register an account.",
          };
        }
        const colorMap: Record<Role, string> = {
          admin: "from-indigo-500 to-violet-600",
          finance: "from-emerald-500 to-teal-600",
          employee: "from-amber-500 to-orange-600",
        };
        const userProfile = {
          id: uid("USR"),
          name: match.name,
          title: ROLE_LABELS[match.role].label,
          email: match.email,
          company: match.company,
          role: match.role,
          department: match.department,
          avatarInitials: makeInitials(match.name),
          avatarColor: colorMap[match.role],
        };
        setState((prev) => ({
          ...prev,
          currentUser: userProfile,
          auditLog: [
            {
              id: uid("AUD"),
              timestamp: nowTimestamp(),
              actor: userProfile.name,
              role: userProfile.role,
              channel: "Manual UI",
              action: "Signed In",
              target: userProfile.company || "NexFlow Workspace",
              outcome: "executed",
              details: `Authenticated as ${userProfile.email}.`,
            },
            ...prev.auditLog,
          ],
        }));
        setIsAuthenticated(true);
        setActiveTab("overview");
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ email, role: match.role }));
        pushToast(`Signed in as ${userProfile.name}`, "success");
        return { ok: true };
      } catch {
        return { ok: false, error: "Sign-in failed. Please try again." };
      }
    },
    [demoLogin, pushToast]
  );

  const logout = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    pushToast("Signed out safely", "info");
  }, [pushToast]);

  const updateUserProfile = useCallback(
    async (payload: { full_name: string; avatar_url: string | null; company: string }) => {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return { ok: false, error: "Your session has expired. Please sign in again." };

        const { error } = await supabase
          .from("user_profiles")
          .update({
            full_name: payload.full_name,
            avatar_url: payload.avatar_url,
            company: payload.company,
          })
          .eq("id", user.id);

        if (error) return { ok: false, error: error.message };
      }

      setState((prev) => ({
        ...prev,
        currentUser: {
          ...prev.currentUser,
          name: payload.full_name,
          company: payload.company,
          avatarUrl: payload.avatar_url,
          avatarInitials: makeInitials(payload.full_name),
        },
      }));
      pushToast("Profile updated successfully", "success");
      return { ok: true };
    },
    [pushToast]
  );

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(CHAT_KEY);
    setState(INITIAL_STATE);
    setMessages([createWelcomeMessage(INITIAL_STATE, nowTimeLabel())]);
    setActiveTab("overview");
    pushToast("Demo data reset to initial state", "info");
  }, [pushToast]);

  return (
    <NexFlowContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        dbMode,
        isAuthenticated,
        authReady,
        login,
        signup,
        demoLogin,
        logout,
        updateUserProfile,
        messages,
        sendCommand,
        injectAssistantMessage,
        isThinking,
        switchRole,
        approveInvoice,
        rejectInvoice,
        flagInvoice,
        payInvoice,
        bulkApproveInvoices,
        addInvoice,
        approveLeave,
        rejectLeave,
        submitLeave,
        approvePO,
        rejectPO,
        createPO,
        resolveTicket,
        undoAction,
        markNotificationsRead,
        resetDemo,
        toasts,
        pushToast,
        commandPaletteOpen,
        setCommandPaletteOpen,
      }}
    >
      {children}
    </NexFlowContext.Provider>
  );
}

export function useNexFlow() {
  const ctx = useContext(NexFlowContext);
  if (!ctx) throw new Error("useNexFlow must be used inside NexFlowProvider");
  return ctx;
}
