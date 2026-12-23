import {
  AssistantAction,
  AssistantBlock,
  ChartDataPoint,
  ChatMessage,
  Department,
  Invoice,
  LeaveType,
  NexFlowState,
  TraceStep,
} from "@/types/nexflow";
import { hasPermission, Permission, requiredRoleLabel, ROLE_LABELS } from "@/lib/rbac";
import { addDaysISO, detectDuplicates, formatCurrency, nowTimeLabel, todayISO, uid } from "@/lib/utils";

const DEPARTMENTS: Department[] = [
  "Engineering",
  "Operations",
  "Marketing",
  "Sales",
  "Finance",
  "HR",
];

function extractId(text: string, prefix: "INV" | "PO" | "LV" | "TKT" | "PAY"): string | undefined {
  const re = new RegExp(`\\b(${prefix}-\\d{3,6})\\b`, "i");
  const m = text.match(re);
  return m ? m[1].toUpperCase() : undefined;
}

function extractDepartment(text: string): Department | undefined {
  const t = text.toLowerCase();
  return DEPARTMENTS.find((d) => new RegExp(`\\b${d.toLowerCase()}\\b`, "i").test(t));
}

function extractAmountThreshold(text: string): { op: "gt" | "lt"; value: number } | undefined {
  const gtMatch = text.match(/(?:over|above|greater\s+than|more\s+than|>|exceeding)\s*\$?([\d,]+(?:\.\d+)?)\s*(k)?/i);
  if (gtMatch) {
    const val = parseFloat(gtMatch[1].replace(/,/g, "")) * (gtMatch[2] ? 1000 : 1);
    return { op: "gt", value: val };
  }
  const ltMatch = text.match(/(?:under|below|less\s+than|<|up\s+to)\s*\$?([\d,]+(?:\.\d+)?)\s*(k)?/i);
  if (ltMatch) {
    const val = parseFloat(ltMatch[1].replace(/,/g, "")) * (ltMatch[2] ? 1000 : 1);
    return { op: "lt", value: val };
  }
  return undefined;
}

function buildDeniedMessage(
  query: string,
  intent: string,
  permission: Permission,
  actionDesc: string,
  state: NexFlowState
): { message: ChatMessage; auditAction?: string } {
  const roleInfo = ROLE_LABELS[state.currentUser.role];
  const reqRole = requiredRoleLabel(permission);
  const message: ChatMessage = {
    id: uid("MSG"),
    sender: "assistant",
    timestamp: nowTimeLabel(),
    roleSnapshot: state.currentUser.role,
    intent,
    confidence: 96,
    rbacStatus: "denied",
    text: `Access denied — your current role (**${roleInfo.label}**) does not have permission to **${actionDesc}**. This blocked attempt has been recorded in the immutable Audit Log.`,
    trace: [
      { label: "Intent", value: intent, status: "ok" },
      { label: "Actor", value: `${state.currentUser.name} (${roleInfo.label})`, status: "info" },
      { label: "Permission Check", value: `${permission} → DENIED`, status: "denied" },
      { label: "Audit Log", value: "Logged security denial", status: "warn" },
    ],
    blocks: [
      {
        type: "rbac_denied",
        title: "Authorization Guardrail Triggered",
        data: {
          permission,
          actionDesc,
          currentRole: roleInfo.label,
          requiredRole: reqRole,
          query,
        },
      },
    ],
    actions: [
      ...(reqRole.includes("Finance")
        ? [
            {
              id: uid("ACT"),
              label: "Switch to Finance Manager",
              variant: "secondary" as const,
              type: "switch_role" as const,
              payload: { role: "finance" },
            },
          ]
        : []),
      {
        id: uid("ACT"),
        label: "Switch to Admin (VP Ops)",
        variant: "primary" as const,
        type: "switch_role",
        payload: { role: "admin" },
      },
    ],
    followUps: [
      "Show my pending leave requests",
      "What can I do with my current role?",
      "Show open customer support tickets",
    ],
  };
  return { message, auditAction: `Blocked: ${actionDesc}` };
}

function buildSpendByDept(invoices: Invoice[]): ChartDataPoint[] {
  const map: Record<string, number> = {};
  for (const inv of invoices) {
    if (inv.status === "rejected" || inv.status === "flagged") continue;
    map[inv.department] = (map[inv.department] || 0) + inv.total;
  }
  return Object.entries(map)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);
}

export interface EngineResult {
  message: ChatMessage;
  autoExecute?: {
    type:
      | "approve_invoice"
      | "reject_invoice"
      | "pay_invoice"
      | "approve_leave"
      | "reject_leave"
      | "approve_po"
      | "reject_po"
      | "resolve_ticket"
      | "flag_duplicate";
    id: string;
    undoLabel: string;
  };
  logDenied?: {
    action: string;
    target: string;
    details: string;
  };
}

export function processNaturalLanguageQuery(rawInput: string, state: NexFlowState): EngineResult {
  const input = rawInput.trim();
  const q = input.toLowerCase();
  const role = state.currentUser.role;

  const invId = extractId(input, "INV");
  const poId = extractId(input, "PO");
  const lvId = extractId(input, "LV");
  const tktId = extractId(input, "TKT");
  const dept = extractDepartment(input);
  const amountFilter = extractAmountThreshold(input);

  // 1. HELP / CAPABILITIES
  if (/^(help|what can you do|commands|capabilities|hi|hello|hey)\b/i.test(q) || q.includes("current role")) {
    const roleInfo = ROLE_LABELS[role];
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "help_capabilities",
        confidence: 99,
        rbacStatus: "allowed",
        text: `Hi ${state.currentUser.name.split(" ")[0]}! You're signed in as **${roleInfo.label}** (${roleInfo.badge}). I connect across Invoices, Approvals, HR Leave, Purchase Orders, Customer Support, Payments, and Audit Logs. Try any command below:`,
        trace: [
          { label: "Intent", value: "help_capabilities", status: "ok" },
          { label: "Active Role", value: `${roleInfo.label} (${roleInfo.badge})`, status: "info" },
        ],
        blocks: [
          {
            type: "kpis",
            title: "Live Operations Pulse",
            data: {
              pendingInvoices: state.invoices.filter((i) => i.status === "pending" || i.status === "overdue").length,
              duplicates: detectDuplicates(state.invoices).length,
              pendingLeaves: state.leaveRequests.filter((l) => l.status === "pending").length,
              urgentTickets: state.tickets.filter((t) => t.status !== "resolved" && (t.priority === "Urgent" || t.priority === "High")).length,
            },
          },
        ],
        followUps: [
          "What needs my approval today?",
          "Detect duplicate invoices",
          "Generate an executive summary report",
          "Show overdue invoices",
        ],
      },
    };
  }

  // 2. DUPLICATE DETECTION
  if (/(duplicate|double[\s-]bill|double[\s-]charge|same invoice|fraud|anomal)/.test(q) && !q.includes("ticket")) {
    if (!hasPermission(role, "invoice:read_all")) {
      const denied = buildDeniedMessage(input, "detect_duplicates", "invoice:read_all", "scan company-wide invoices for duplicates", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Duplicate Scan", target: "Invoice Ledger", details: `Query: "${input}"` },
      };
    }
    const pairs = detectDuplicates(state.invoices);
    const totalSavings = pairs.reduce((sum, p) => sum + p.duplicate.total, 0);
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "detect_duplicates",
        confidence: 98.4,
        rbacStatus: "allowed",
        text:
          pairs.length > 0
            ? `AI duplicate detection scanned **${state.invoices.length} invoices** and caught **${pairs.length} likely duplicate pair(s)** totaling **${formatCurrency(totalSavings)}** at risk of double payment.`
            : `Scanned **${state.invoices.length} invoices** using fuzzy vendor matching, PO cross-referencing, amount equality, and issue-date windows. Zero duplicate threats found.`,
        trace: [
          { label: "Intent", value: "detect_duplicates", status: "ok" },
          { label: "Algorithm", value: "Levenshtein + PO + Amount + Date Window", status: "info" },
          { label: "RBAC", value: "invoice:read_all → ALLOWED", status: "ok" },
          { label: "Matches", value: `${pairs.length} pair(s) flagged`, status: pairs.length ? "warn" : "ok" },
        ],
        blocks: pairs.length
          ? [
              {
                type: "duplicates",
                title: `Duplicate Prevention Alerts (${formatCurrency(totalSavings)} Protected)`,
                data: { pairs },
              },
            ]
          : undefined,
        followUps: [
          "Show overdue invoices",
          "Show department spend breakdown",
          "What needs my approval today?",
        ],
      },
    };
  }

  // 3. APPROVE / REJECT / PAY SPECIFIC INVOICE
  if (invId && /(approve|accept|confirm|authorize|pay|settle|reject|decline|block|flag)/.test(q)) {
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) {
      return {
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: "invoice_action",
          confidence: 90,
          rbacStatus: "allowed",
          text: `I couldn't find invoice **${invId}** in the ledger. Try checking the ID or ask *"Show all invoices"*.`,
          followUps: ["Show pending invoices", "Show overdue invoices"],
        },
      };
    }

    const isReject = /(reject|decline|cancel)/.test(q);
    const isFlag = /(flag|block|hold|duplicate)/.test(q);
    const isPay = /\b(pay|settle|disburse|release)\b/.test(q) && !isReject;
    const neededPerm: Permission = isPay
      ? "invoice:pay"
      : isReject
      ? "invoice:reject"
      : isFlag
      ? "invoice:flag"
      : inv.total >= 10000
      ? "invoice:approve_high_value"
      : "invoice:approve";

    if (!hasPermission(role, neededPerm)) {
      const actionVerb = isPay ? `pay ${inv.id}` : isReject ? `reject ${inv.id}` : isFlag ? `flag ${inv.id}` : `approve ${inv.id}`;
      const denied = buildDeniedMessage(input, "invoice_action", neededPerm, `${actionVerb} (${formatCurrency(inv.total)})`, state);
      return {
        message: denied.message,
        logDenied: {
          action: `Attempted to ${actionVerb}`,
          target: `${inv.id} (${formatCurrency(inv.total)})`,
          details: `RBAC denied '${neededPerm}' via AI Assistant command: "${input}"`,
        },
      };
    }

    // Safety guardrail: High-value (> $10,000) or flagged duplicate requires explicit human confirmation!
    if ((inv.total >= 10000 && !isReject && !isFlag) || (inv.status === "flagged" && !isReject && !isFlag)) {
      return {
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: isPay ? "pay_invoice_confirm" : "approve_invoice_confirm",
          confidence: 97,
          rbacStatus: "allowed",
          text:
            inv.status === "flagged"
              ? `**Safety Hold:** ${inv.id} (${formatCurrency(inv.total)}) is currently **flagged as a duplicate** of ${inv.duplicateOf}. I will not auto-approve it without explicit override confirmation.`
              : `**Policy Guardrail:** ${inv.id} from **${inv.vendor}** is **${formatCurrency(inv.total)}**, which exceeds the $10,000 auto-execution threshold. Please confirm below to execute.`,
          trace: [
            { label: "Intent", value: isPay ? "pay_invoice" : "approve_invoice", status: "ok" },
            { label: "Entity", value: `${inv.id} · ${inv.vendor} · ${formatCurrency(inv.total)}`, status: "info" },
            { label: "RBAC", value: `${neededPerm} → ALLOWED`, status: "ok" },
            { label: "Guardrail", value: inv.status === "flagged" ? "Duplicate Override Check" : "High-Value > $10k Check", status: "warn" },
          ],
          blocks: [
            {
              type: "confirmation",
              title: `Confirm ${isPay ? "Payment" : "Approval"} for ${inv.id}`,
              data: {
                kind: "invoice",
                record: inv,
                warning:
                  inv.status === "flagged"
                    ? `Matches ${inv.duplicateOf} with ${inv.duplicateScore}% similarity. Approving risks double payment.`
                    : `High-value transaction (${formatCurrency(inv.total)}). Will notify Finance and log to Audit trail.`,
              },
            },
          ],
          actions: [
            {
              id: uid("ACT"),
              label: isPay ? `Confirm Pay ${formatCurrency(inv.total)}` : `Confirm Approve ${inv.id}`,
              variant: inv.status === "flagged" ? "danger" : "primary",
              type: isPay ? "pay_invoice" : "approve_invoice",
              payload: { id: inv.id },
            },
            {
              id: uid("ACT"),
              label: "Reject Instead",
              variant: "secondary",
              type: "reject_invoice",
              payload: { id: inv.id },
            },
          ],
        },
      };
    }

    const actionType = isPay ? "pay_invoice" : isReject ? "reject_invoice" : isFlag ? "flag_duplicate" : "approve_invoice";
    const pastTense = isPay ? "Paid & settled" : isReject ? "Rejected" : isFlag ? "Flagged & blocked" : "Approved";
    return {
      autoExecute: {
        type: actionType,
        id: inv.id,
        undoLabel: `${pastTense} ${inv.id}`,
      },
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: actionType,
        confidence: 98,
        rbacStatus: "allowed",
        text: `Done! **${inv.id}** (${inv.vendor} · **${formatCurrency(inv.total)}**) has been **${pastTense.toLowerCase()}**. Audit log and live ledger updated immediately.`,
        trace: [
          { label: "Intent", value: actionType, status: "ok" },
          { label: "Entity", value: `${inv.id} (${formatCurrency(inv.total)})`, status: "info" },
          { label: "RBAC", value: `${neededPerm} → ALLOWED`, status: "ok" },
          { label: "Execution", value: `${pastTense} & Audit Logged`, status: "ok" },
        ],
        blocks: [
          {
            type: "invoices_table",
            title: "Updated Invoice Record",
            data: {
              invoices: [
                {
                  ...inv,
                  status: isPay ? "paid" : isReject ? "rejected" : isFlag ? "flagged" : "approved",
                },
              ],
            },
          },
        ],
        undoSnapshot: {
          label: `${pastTense} ${inv.id}`,
          entityType: "invoice",
          entityId: inv.id,
          previousStatus: inv.status,
        },
        followUps: ["What needs my approval today?", "Show payment tracker", "Show audit log"],
      },
    };
  }

  // 4. BULK APPROVE SAFE PENDING INVOICES
  if (/(bulk|all)\s+approve/.test(q) || (q.includes("approve all") && q.includes("invoice"))) {
    if (!hasPermission(role, "invoice:approve")) {
      const denied = buildDeniedMessage(input, "bulk_approve_invoices", "invoice:approve", "bulk-approve invoices", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Bulk Approve", target: "Pending Invoices", details: `Query: "${input}"` },
      };
    }
    const maxAmt = amountFilter?.op === "lt" ? amountFilter.value : 10000;
    const candidates = state.invoices.filter(
      (i) => (i.status === "pending" || i.status === "overdue") && i.total < maxAmt && !i.duplicateOf
    );
    const totalVal = candidates.reduce((s, i) => s + i.total, 0);
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "bulk_approve_invoices",
        confidence: 95,
        rbacStatus: "allowed",
        text: candidates.length
          ? `Found **${candidates.length} clean invoice(s)** under **${formatCurrency(maxAmt)}** (total **${formatCurrency(totalVal)}**). Flagged duplicates and high-value invoices (> $10k) were automatically excluded for safety.`
          : `No clean pending/overdue invoices found below ${formatCurrency(maxAmt)}.`,
        trace: [
          { label: "Intent", value: "bulk_approve_invoices", status: "ok" },
          { label: "Safety Filter", value: `Excluded duplicates & ≥ ${formatCurrency(maxAmt)}`, status: "info" },
          { label: "RBAC", value: "invoice:approve → ALLOWED", status: "ok" },
        ],
        blocks: candidates.length
          ? [
              {
                type: "invoices_table",
                title: "Eligible Invoices for Bulk Approval",
                data: { invoices: candidates },
              },
            ]
          : undefined,
        actions: candidates.length
          ? [
              {
                id: uid("ACT"),
                label: `Approve All ${candidates.length} (${formatCurrency(totalVal)})`,
                variant: "primary",
                type: "bulk_approve_invoices",
                payload: { ids: candidates.map((c) => c.id) },
              },
            ]
          : undefined,
      },
    };
  }

  // 5. APPROVE / REJECT LEAVE REQUEST
  if (lvId && /(approve|accept|reject|deny|decline)/.test(q)) {
    const lv = state.leaveRequests.find((l) => l.id === lvId);
    if (!lv) {
      return {
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: "leave_action",
          confidence: 90,
          rbacStatus: "allowed",
          text: `Leave request **${lvId}** was not found.`,
        },
      };
    }
    if (!hasPermission(role, "leave:approve")) {
      const denied = buildDeniedMessage(input, "leave_action", "leave:approve", `approve/reject leave request ${lv.id}`, state);
      return {
        message: denied.message,
        logDenied: {
          action: `Attempted to modify leave ${lv.id}`,
          target: `${lv.id} (${lv.employeeName})`,
          details: `RBAC denied 'leave:approve' for ${ROLE_LABELS[role].label}`,
        },
      };
    }
    const isReject = /(reject|deny|decline)/.test(q);
    return {
      autoExecute: {
        type: isReject ? "reject_leave" : "approve_leave",
        id: lv.id,
        undoLabel: `${isReject ? "Rejected" : "Approved"} ${lv.id}`,
      },
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: isReject ? "reject_leave" : "approve_leave",
        confidence: 98,
        rbacStatus: "allowed",
        text: `**${lv.id}** for **${lv.employeeName}** (${lv.type} · ${lv.days} days, ${lv.startDate} → ${lv.endDate}) has been **${isReject ? "rejected" : "approved"}**.`,
        trace: [
          { label: "Intent", value: isReject ? "reject_leave" : "approve_leave", status: "ok" },
          { label: "RBAC", value: "leave:approve → ALLOWED", status: "ok" },
          { label: "Overlap Check", value: lv.teamOverlap || "No conflicts", status: lv.teamOverlap ? "warn" : "ok" },
        ],
        undoSnapshot: {
          label: `${isReject ? "Rejected" : "Approved"} ${lv.id}`,
          entityType: "leave",
          entityId: lv.id,
          previousStatus: lv.status,
        },
        followUps: ["Show all leave requests", "What needs my approval today?"],
      },
    };
  }

  // 6. SUBMIT NEW LEAVE REQUEST (natural language)
  if (/(request|apply|submit|take|book)\b/.test(q) && /(leave|pto|vacation|time off|sick\s+day)/.test(q)) {
    const daysMatch = q.match(/(\d+)\s*(?:day|days)/);
    const days = daysMatch ? Math.min(14, Math.max(1, parseInt(daysMatch[1], 10))) : 2;
    const type: LeaveType = q.includes("sick")
      ? "Sick"
      : q.includes("personal")
      ? "Personal"
      : q.includes("parental")
      ? "Parental"
      : "Annual";
    const start = q.includes("tomorrow") ? addDaysISO(todayISO(), 1) : addDaysISO(todayISO(), 7);
    const end = addDaysISO(start, days - 1);
    const reason = q.includes("because")
      ? input.split(/because/i)[1].trim()
      : q.includes("for ")
      ? input.split(/for\s+/i).slice(1).join(" ").replace(/^\d+\s+days?\s*/i, "").trim() || `${type} leave request`
      : `${type} leave submitted via AI Assistant`;

    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "submit_leave",
        confidence: 95,
        rbacStatus: "allowed",
        text: `I've drafted a **${days}-day ${type} Leave** request for **${state.currentUser.name}** (${start} to ${end}). Review and submit below:`,
        trace: [
          { label: "Intent", value: "submit_leave", status: "ok" },
          { label: "Extracted", value: `${type} · ${days} day(s) · ${start} → ${end}`, status: "info" },
          { label: "RBAC", value: "leave:submit → ALLOWED", status: "ok" },
        ],
        blocks: [
          {
            type: "confirmation",
            title: "Draft Leave Request",
            data: {
              kind: "leave_draft",
              employeeName: state.currentUser.name,
              department: state.currentUser.department,
              type,
              days,
              startDate: start,
              endDate: end,
              reason,
            },
          },
        ],
        actions: [
          {
            id: uid("ACT"),
            label: `Submit ${days}-Day ${type} Leave`,
            variant: "primary",
            type: "submit_leave",
            payload: { type, days, startDate: start, endDate: end, reason },
          },
        ],
      },
    };
  }

  // 7. APPROVE / REJECT PO
  if (poId && /(approve|accept|reject|deny|decline)/.test(q)) {
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po) {
      return {
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: "po_action",
          confidence: 90,
          rbacStatus: "allowed",
          text: `Purchase order **${poId}** was not found.`,
        },
      };
    }
    if (!hasPermission(role, "po:approve")) {
      const denied = buildDeniedMessage(input, "po_action", "po:approve", `approve/reject ${po.id}`, state);
      return {
        message: denied.message,
        logDenied: { action: `Attempted PO action on ${po.id}`, target: `${po.id} (${formatCurrency(po.total)})`, details: `Denied for ${role}` },
      };
    }
    const isReject = /(reject|deny|decline)/.test(q);
    return {
      autoExecute: {
        type: isReject ? "reject_po" : "approve_po",
        id: po.id,
        undoLabel: `${isReject ? "Rejected" : "Approved"} ${po.id}`,
      },
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: isReject ? "reject_po" : "approve_po",
        confidence: 97,
        rbacStatus: "allowed",
        text: `Purchase Order **${po.id}** (${po.item} · **${formatCurrency(po.total)}** from ${po.vendor}) has been **${isReject ? "rejected" : "approved"}**.`,
        trace: [
          { label: "Intent", value: isReject ? "reject_po" : "approve_po", status: "ok" },
          { label: "Budget Check", value: `${formatCurrency(po.budgetRemaining)} remaining in ${po.department}`, status: "ok" },
          { label: "RBAC", value: "po:approve → ALLOWED", status: "ok" },
        ],
        undoSnapshot: {
          label: `${isReject ? "Rejected" : "Approved"} ${po.id}`,
          entityType: "po",
          entityId: po.id,
          previousStatus: po.status,
        },
      },
    };
  }

  // 8. CREATE PURCHASE ORDER
  if (/(create|draft|raise|new)\b/.test(q) && /(po\b|purchase order)/.test(q)) {
    const qtyMatch = q.match(/\b(\d+)\s+([a-z][a-z\s"-]{2,26}?)(?:\s+from|\s+for|\s*$)/i);
    const totalMatch = input.match(/\$\s*([\d,]+)/);
    const vendorMatch = input.match(/from\s+([A-Za-z0-9\s.&]+?)(?:\s+for|\s*$)/i);
    const quantity = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;
    const item = qtyMatch ? qtyMatch[2].trim() : "Enterprise equipment bundle";
    const vendor = vendorMatch ? vendorMatch[1].trim() : "TechGear Pro";
    const total = totalMatch ? parseInt(totalMatch[1].replace(/,/g, ""), 10) : quantity * 1200;
    const unitPrice = Math.round((total / quantity) * 100) / 100;
    const poDept = dept || state.currentUser.department;

    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "create_po",
        confidence: 94,
        rbacStatus: "allowed",
        text: `Drafted a Purchase Order for **${quantity}× ${item}** from **${vendor}** totaling **${formatCurrency(total)}** (${poDept}). Confirm below to add it to the approval queue:`,
        trace: [
          { label: "Intent", value: "create_po", status: "ok" },
          { label: "Extracted", value: `${quantity}× ${item} · ${vendor} · ${formatCurrency(total)}`, status: "info" },
          { label: "RBAC", value: "po:create → ALLOWED", status: "ok" },
        ],
        blocks: [
          {
            type: "confirmation",
            title: "Draft Purchase Order",
            data: { kind: "po_draft", vendor, item, quantity, unitPrice, total, department: poDept },
          },
        ],
        actions: [
          {
            id: uid("ACT"),
            label: `Create PO (${formatCurrency(total)})`,
            variant: "primary",
            type: "create_po",
            payload: { vendor, item, quantity, unitPrice, total, department: poDept },
          },
        ],
      },
    };
  }

  // 9. RESOLVE / DRAFT REPLY TO TICKET
  if (tktId && /(resolve|close|reply|respond|answer|draft)/.test(q)) {
    const ticket = state.tickets.find((t) => t.id === tktId);
    if (!ticket) {
      return {
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: "ticket_action",
          confidence: 90,
          rbacStatus: "allowed",
          text: `Support ticket **${tktId}** was not found.`,
        },
      };
    }
    if (/(resolve|close)/.test(q) && !/(draft|reply)/.test(q)) {
      return {
        autoExecute: { type: "resolve_ticket", id: ticket.id, undoLabel: `Resolved ${ticket.id}` },
        message: {
          id: uid("MSG"),
          sender: "assistant",
          timestamp: nowTimeLabel(),
          roleSnapshot: role,
          intent: "resolve_ticket",
          confidence: 97,
          rbacStatus: "allowed",
          text: `Ticket **${ticket.id}** (${ticket.company} — *${ticket.subject}*) marked as **resolved**.`,
          undoSnapshot: {
            label: `Resolved ${ticket.id}`,
            entityType: "ticket",
            entityId: ticket.id,
            previousStatus: ticket.status,
          },
        },
      };
    }
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "draft_ticket_reply",
        confidence: ticket.aiConfidence,
        rbacStatus: "allowed",
        text: `Here's an AI-drafted reply for **${ticket.id}** (${ticket.customer} at ${ticket.company}, sentiment: **${ticket.sentiment}**):`,
        trace: [
          { label: "Intent", value: "draft_ticket_reply", status: "ok" },
          { label: "Sentiment", value: ticket.sentiment, status: ticket.sentiment === "Frustrated" ? "warn" : "ok" },
          { label: "Confidence", value: `${ticket.aiConfidence}%`, status: "info" },
        ],
        blocks: [{ type: "tickets_table", title: `Draft Reply for ${ticket.id}`, data: { tickets: [ticket], showDraft: true } }],
        actions: [
          {
            id: uid("ACT"),
            label: `Send AI Reply & Resolve ${ticket.id}`,
            variant: "primary",
            type: "send_ticket_reply",
            payload: { id: ticket.id, reply: ticket.aiDraftReply },
          },
        ],
      },
    };
  }

  // 10. EXECUTIVE REPORT / SPEND BREAKDOWN / ANALYTICS
  if (/(report|summary|executive|analytics|breakdown|spend by|chart|dashboard|briefing|insight)/.test(q)) {
    if (!hasPermission(role, "report:generate")) {
      const denied = buildDeniedMessage(input, "generate_report", "report:generate", "generate financial & executive reports", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Executive Report", target: "Reports", details: `Query: "${input}"` },
      };
    }
    const spendData = buildSpendByDept(state.invoices);
    const totalSpend = state.invoices
      .filter((i) => i.status !== "flagged" && i.status !== "rejected")
      .reduce((s, i) => s + i.total, 0);
    const overdueVal = state.invoices
      .filter((i) => i.status === "overdue")
      .reduce((s, i) => s + i.total, 0);
    const duplicates = detectDuplicates(state.invoices);
    const dupSavings = duplicates.reduce((s, d) => s + d.duplicate.total, 0);
    const pendingApprovals =
      state.invoices.filter((i) => i.status === "pending" || i.status === "overdue").length +
      state.leaveRequests.filter((l) => l.status === "pending").length +
      state.purchaseOrders.filter((p) => p.status === "pending").length;

    const reportMd = `# NexFlow AI Executive Operations Report\nGenerated: ${new Date().toLocaleString()}\nPrepared for: ${state.currentUser.name} (${ROLE_LABELS[role].label})\n\n## Key Metrics\n- Total Valid Invoice Spend: ${formatCurrency(totalSpend)}\n- Overdue Exposure: ${formatCurrency(overdueVal)}\n- Duplicate Payments Prevented: ${formatCurrency(dupSavings)} (${duplicates.length} pairs)\n- Pending Cross-Dept Approvals: ${pendingApprovals}\n- Automation Time Saved: ${state.hoursSaved} hrs (${state.tasksAutomated} tasks)\n\n## Spend by Department\n${spendData.map((d) => `- ${d.name}: ${formatCurrency(d.value)}`).join("\n")}\n\n## Immediate AI Recommendations\n1. Clear overdue vendor payments (${formatCurrency(overdueVal)}) to protect vendor SLAs.\n2. Confirm & archive duplicate invoices (${duplicates.map((d) => d.duplicate.id).join(", ") || "none"}).\n3. Escalate urgent ticket TKT-882 (Helios Retail, frustrated sentiment, SLA active).`;

    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "generate_report",
        confidence: 99,
        rbacStatus: "allowed",
        text: `Generated your **Executive Operations Report**. Valid spend is **${formatCurrency(totalSpend)}**, duplicate guards saved **${formatCurrency(dupSavings)}**, and **${pendingApprovals} items** await cross-department approval.`,
        trace: [
          { label: "Intent", value: "generate_report", status: "ok" },
          { label: "Sources", value: "Invoices + Leave + POs + Tickets + Audit", status: "info" },
          { label: "RBAC", value: "report:generate → ALLOWED", status: "ok" },
        ],
        blocks: [
          {
            type: "report",
            title: "Executive Operations Briefing",
            data: {
              totalSpend,
              overdueVal,
              dupSavings,
              duplicateCount: duplicates.length,
              pendingApprovals,
              hoursSaved: state.hoursSaved,
              tasksAutomated: state.tasksAutomated,
              markdown: reportMd,
            },
          },
          {
            type: "chart",
            title: "Department Spend Allocation (USD)",
            data: { points: spendData, kind: "bar" },
          },
        ],
        actions: [
          {
            id: uid("ACT"),
            label: "Download Report (.md)",
            variant: "primary",
            type: "download_md",
            payload: { filename: `nexflow-report-${todayISO()}.md`, content: reportMd },
          },
          {
            id: uid("ACT"),
            label: "Export Invoices (.csv)",
            variant: "secondary",
            type: "download_csv",
            payload: { filename: `nexflow-invoices-${todayISO()}.csv` },
          },
        ],
        followUps: [
          "Detect duplicate invoices",
          "Show overdue invoices",
          "What needs my approval today?",
        ],
      },
    };
  }

  // 11. UNIFIED PENDING APPROVALS
  if (/(approval|approve today|needs my attention|pending action|inbox|queue|what.?s pending|to review)/.test(q)) {
    const canApproveInv = hasPermission(role, "invoice:approve");
    const canApproveLeave = hasPermission(role, "leave:approve");
    const canApprovePo = hasPermission(role, "po:approve");

    const invQueue = canApproveInv ? state.invoices.filter((i) => i.status === "pending" || i.status === "overdue") : [];
    const lvQueue = canApproveLeave ? state.leaveRequests.filter((l) => l.status === "pending") : [];
    const poQueue = canApprovePo ? state.purchaseOrders.filter((p) => p.status === "pending") : [];
    const total = invQueue.length + lvQueue.length + poQueue.length;

    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "list_approvals",
        confidence: 97,
        rbacStatus: "allowed",
        text:
          total > 0
            ? `You have **${total} pending approval(s)** authorized for your role (**${ROLE_LABELS[role].label}**): ${invQueue.length} invoice(s), ${lvQueue.length} leave request(s), and ${poQueue.length} purchase order(s).`
            : `No approvals are pending for your **${ROLE_LABELS[role].label}** role right now. (Employee roles cannot approve financial or HR workflows.)`,
        trace: [
          { label: "Intent", value: "list_approvals", status: "ok" },
          { label: "Scoped Permissions", value: `Inv:${canApproveInv ? "Y" : "N"} Leave:${canApproveLeave ? "Y" : "N"} PO:${canApprovePo ? "Y" : "N"}`, status: "info" },
        ],
        blocks: [
          {
            type: "approvals_summary",
            title: "Authorized Approval Queue",
            data: { invoices: invQueue, leaveRequests: lvQueue, purchaseOrders: poQueue },
          },
        ],
        followUps: [
          "Detect duplicate invoices",
          "Bulk approve invoices under $10k",
          "Show urgent customer tickets",
        ],
      },
    };
  }

  // 12. QUERY INVOICES
  if (/(invoice|bill|vendor|overdue|unpaid)/.test(q) || invId) {
    if (!hasPermission(role, "invoice:read_all")) {
      const denied = buildDeniedMessage(input, "query_invoices", "invoice:read_all", "view company-wide invoices and vendor bills", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Invoice Query", target: "Invoice Ledger", details: `Query: "${input}"` },
      };
    }

    let list = [...state.invoices];
    const filters: string[] = [];
    if (invId) {
      list = list.filter((i) => i.id === invId);
      filters.push(invId);
    }
    if (q.includes("overdue")) {
      list = list.filter((i) => i.status === "overdue");
      filters.push("status=overdue");
    } else if (q.includes("pending")) {
      list = list.filter((i) => i.status === "pending");
      filters.push("status=pending");
    } else if (q.includes("paid")) {
      list = list.filter((i) => i.status === "paid");
      filters.push("status=paid");
    } else if (q.includes("flagged")) {
      list = list.filter((i) => i.status === "flagged");
      filters.push("status=flagged");
    }
    if (dept) {
      list = list.filter((i) => i.department === dept);
      filters.push(`dept=${dept}`);
    }
    if (amountFilter) {
      list = list.filter((i) => (amountFilter.op === "gt" ? i.total > amountFilter.value : i.total < amountFilter.value));
      filters.push(`total ${amountFilter.op === "gt" ? ">" : "<"} ${formatCurrency(amountFilter.value)}`);
    }
    const vendorMatch = state.invoices.find((i) => q.includes(i.vendor.split(" ")[0].toLowerCase()));
    if (vendorMatch && !invId) {
      list = list.filter((i) => i.vendor === vendorMatch.vendor);
      filters.push(`vendor=${vendorMatch.vendor}`);
    }

    const total = list.reduce((s, i) => s + i.total, 0);
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_invoices",
        confidence: 97,
        rbacStatus: "allowed",
        text: `Found **${list.length} invoice(s)**${filters.length ? ` matching \`${filters.join(" · ")}\`` : ""} totaling **${formatCurrency(total)}**. Use the inline controls to approve, pay, or inspect.`,
        trace: [
          { label: "Intent", value: "query_invoices", status: "ok" },
          { label: "Entities", value: filters.length ? filters.join(", ") : "all records", status: "info" },
          { label: "RBAC", value: "invoice:read_all → ALLOWED", status: "ok" },
        ],
        blocks: [{ type: "invoices_table", title: `Invoices (${list.length})`, data: { invoices: list } }],
        followUps: [
          "Detect duplicate invoices",
          "Show department spend breakdown",
          "Bulk approve invoices under $10k",
        ],
      },
    };
  }

  // 13. QUERY LEAVE REQUESTS
  if (/(leave|pto|vacation|time off|absence|overlap|employee)/.test(q)) {
    const canReadAll = hasPermission(role, "leave:read_all");
    let list = canReadAll
      ? state.leaveRequests
      : state.leaveRequests.filter((l) => l.employeeName === state.currentUser.name);

    if (q.includes("pending")) list = list.filter((l) => l.status === "pending");
    if (q.includes("overlap") || q.includes("conflict")) list = list.filter((l) => Boolean(l.teamOverlap));
    if (dept && canReadAll) list = list.filter((l) => l.department === dept);

    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_leave",
        confidence: 96,
        rbacStatus: "allowed",
        text: canReadAll
          ? `Showing **${list.length} employee leave request(s)** across the organization. AI flagged **${state.leaveRequests.filter((l) => l.teamOverlap).length}** team overlap risk(s).`
          : `Showing your own leave requests (**${list.length} record(s)**). Company-wide HR records are restricted to Admin roles.`,
        trace: [
          { label: "Intent", value: "query_leave", status: "ok" },
          { label: "Scope", value: canReadAll ? "leave:read_all" : "leave:read_own", status: "info" },
        ],
        blocks: [{ type: "leave_table", title: "Leave Requests", data: { leaveRequests: list } }],
        followUps: [
          "Request 3 days of annual leave for family trip",
          "What needs my approval today?",
        ],
      },
    };
  }

  // 14. QUERY PURCHASE ORDERS
  if (/(purchase order|\bpo\b|\bpos\b|procurement|budget)/.test(q)) {
    if (!hasPermission(role, "po:read_all")) {
      const denied = buildDeniedMessage(input, "query_pos", "po:read_all", "view organization purchase orders", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: PO Query", target: "Purchase Orders", details: `Query: "${input}"` },
      };
    }
    let list = [...state.purchaseOrders];
    if (q.includes("pending")) list = list.filter((p) => p.status === "pending");
    if (dept) list = list.filter((p) => p.department === dept);

    const total = list.reduce((s, p) => s + p.total, 0);
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_pos",
        confidence: 96,
        rbacStatus: "allowed",
        text: `Found **${list.length} purchase order(s)** totaling **${formatCurrency(total)}**.`,
        trace: [
          { label: "Intent", value: "query_pos", status: "ok" },
          { label: "RBAC", value: "po:read_all → ALLOWED", status: "ok" },
        ],
        blocks: [{ type: "po_table", title: "Purchase Orders", data: { purchaseOrders: list } }],
        followUps: ["Create a PO for 4 monitors from TechGear for $2400", "Approve PO-2091"],
      },
    };
  }

  // 15. QUERY SUPPORT TICKETS
  if (/(ticket|customer|support|query|queries|sla|refund|escalat)/.test(q)) {
    let list = [...state.tickets];
    if (q.includes("urgent") || q.includes("escalat")) {
      list = list.filter((t) => t.priority === "Urgent" || t.status === "escalated" || t.priority === "High");
    } else if (q.includes("open")) {
      list = list.filter((t) => t.status !== "resolved");
    }
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_tickets",
        confidence: 96,
        rbacStatus: "allowed",
        text: `Found **${list.length} customer support ticket(s)** prioritized by AI sentiment & SLA urgency.`,
        trace: [
          { label: "Intent", value: "query_tickets", status: "ok" },
          { label: "Triage", value: "Sorted by SLA & Sentiment", status: "info" },
        ],
        blocks: [{ type: "tickets_table", title: "Customer Support Queue", data: { tickets: list } }],
        followUps: ["Draft reply for TKT-882", "Resolve TKT-884"],
      },
    };
  }

  // 16. PAYMENTS
  if (/(payment|wire|ach|settled|disburse)/.test(q)) {
    if (!hasPermission(role, "payment:read_all")) {
      const denied = buildDeniedMessage(input, "query_payments", "payment:read_all", "inspect company payment disbursements", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Payment Query", target: "Payments Ledger", details: `Query: "${input}"` },
      };
    }
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_payments",
        confidence: 95,
        rbacStatus: "allowed",
        text: `Showing **${state.payments.length} payment record(s)** across ACH, Wire, and Corporate Card rails (including **1 blocked duplicate payment**).`,
        blocks: [{ type: "payments_table", title: "Payment Tracker", data: { payments: state.payments } }],
      },
    };
  }

  // 17. AUDIT LOG
  if (/(audit|log|history|security|who approved|denied|compliance)/.test(q)) {
    if (!hasPermission(role, "audit:read")) {
      const denied = buildDeniedMessage(input, "query_audit", "audit:read", "view the security & audit trail", state);
      return {
        message: denied.message,
        logDenied: { action: "RBAC Denied: Audit Log", target: "Audit Trail", details: `Query: "${input}"` },
      };
    }
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "query_audit",
        confidence: 98,
        rbacStatus: "allowed",
        text: `Showing the latest **${Math.min(8, state.auditLog.length)} immutable audit events** across AI Assistant, OCR Engine, and Manual UI actions.`,
        blocks: [{ type: "audit_table", title: "Audit & Security Log", data: { entries: state.auditLog.slice(0, 8) } }],
      },
    };
  }

  // 18. FALLBACK SMART SEARCH
  const qLower = q;
  const matchedInv = hasPermission(role, "invoice:read_all")
    ? state.invoices.filter((i) => `${i.id} ${i.vendor} ${i.department} ${i.aiSummary}`.toLowerCase().includes(qLower))
    : [];
  const matchedTkt = state.tickets.filter((t) => `${t.id} ${t.company} ${t.customer} ${t.subject}`.toLowerCase().includes(qLower));
  const matchedPo = hasPermission(role, "po:read_all")
    ? state.purchaseOrders.filter((p) => `${p.id} ${p.vendor} ${p.item} ${p.department}`.toLowerCase().includes(qLower))
    : [];

  if (matchedInv.length || matchedTkt.length || matchedPo.length) {
    const blocks: AssistantBlock[] = [];
    if (matchedInv.length) blocks.push({ type: "invoices_table", title: "Matching Invoices", data: { invoices: matchedInv } });
    if (matchedPo.length) blocks.push({ type: "po_table", title: "Matching Purchase Orders", data: { purchaseOrders: matchedPo } });
    if (matchedTkt.length) blocks.push({ type: "tickets_table", title: "Matching Support Tickets", data: { tickets: matchedTkt } });
    return {
      message: {
        id: uid("MSG"),
        sender: "assistant",
        timestamp: nowTimeLabel(),
        roleSnapshot: role,
        intent: "cross_entity_search",
        confidence: 86,
        rbacStatus: "allowed",
        text: `Found **${matchedInv.length + matchedPo.length + matchedTkt.length} matching record(s)** for *"${input}"*.`,
        blocks,
      },
    };
  }

  return {
    message: {
      id: uid("MSG"),
      sender: "assistant",
      timestamp: nowTimeLabel(),
      roleSnapshot: role,
      intent: "clarification",
      confidence: 62,
      rbacStatus: "n/a",
      text: `I understood your request *"${input}"*, but I'd like to route it accurately. Try asking about **invoices**, **duplicates**, **leave requests**, **purchase orders**, **support tickets**, **approvals**, **payments**, or **executive reports** — or paste an invoice receipt using the **Scan Invoice** button below.`,
      trace: [
        { label: "Intent", value: "clarification_needed", status: "warn" },
        { label: "Hint", value: "Specify record type or ID (e.g. INV-1042)", status: "info" },
      ],
      followUps: [
        "What needs my approval today?",
        "Detect duplicate invoices",
        "Show overdue invoices",
        "Generate an executive summary report",
      ],
    },
  };
}
